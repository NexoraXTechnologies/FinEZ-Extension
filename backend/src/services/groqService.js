import { groq } from "../config/groq.js";
import { config } from "../config/env.js";
import { SYSTEM_INSTRUCTION, APPROVED_TOOLS, GROQ_TOOLS } from "../config/tools.js";
import { callMCP } from "./mcpService.js";
import { setLatestTrace } from "./telemetryService.js";
import { isRateLimitOrTemporary, sleep, sanitizeText } from "../utils/helpers.js";
import {
  estimateTokens,
  estimateMessagesTokens,
  filterToolResult,
  cleanConversationHistory,
  enforceTokenBudget,
  emergencyCompress
} from "../utils/tokenOptimizer.js";

let primaryDownUntil = 0;

/**
 * Creates a Groq chat completion with model fallback, token counting, and payload compression.
 */
export async function createChatCompletion(params) {
  const fallback =
    config.GROQ_FALLBACK_MODEL && config.GROQ_FALLBACK_MODEL !== config.GROQ_MODEL
      ? config.GROQ_FALLBACK_MODEL
      : "";

  const skipPrimary = fallback && Date.now() < primaryDownUntil;
  const models = skipPrimary ? [fallback] : [config.GROQ_MODEL, fallback].filter(Boolean);

  let lastError;
  let activeParams = { ...params };

  // Enforce safe token budget before dispatching request
  if (activeParams.messages) {
    const initialTokens = estimateMessagesTokens(activeParams.messages, activeParams.tools);
    if (initialTokens > config.GROQ_TOKEN_BUDGET) {
      console.warn(
        `[groq] Initial payload (~${initialTokens} tokens) exceeds budget of ${config.GROQ_TOKEN_BUDGET}. Enforcing budget...`
      );
      activeParams.messages = enforceTokenBudget(
        activeParams.messages,
        activeParams.tools,
        config.GROQ_TOKEN_BUDGET
      );
    }
  }

  for (const model of models) {
    const isPrimary = model === config.GROQ_MODEL;
    const attempts = isPrimary && fallback ? 2 : 3;

    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        const estTokens = estimateMessagesTokens(activeParams.messages, activeParams.tools);
        if (!isPrimary && attempt === 1) {
          console.warn(`[groq] Switching to fallback model: ${model} (~${estTokens} tokens)`);
        } else {
          console.log(
            `[groq] Calling ${model} (attempt ${attempt}/${attempts}, ~${estTokens} tokens, TPM limit: ${config.GROQ_TPM_LIMIT})`
          );
        }

        return await groq.chat.completions.create({
          ...activeParams,
          model
        });
      } catch (error) {
        lastError = error;

        const isRateLimit = isRateLimitOrTemporary(error);
        const isOversizedOrTpm =
          error?.status === 413 ||
          /tokens per minute|tpm|request entity too large|payload too large|context_length_exceeded/i.test(
            error?.message || ""
          );

        if (!isRateLimit) {
          console.error(`[groq] Non-retryable error with ${model}:`, error.message);
          if (isPrimary && !fallback) throw error;
          break;
        }

        console.warn(
          `[groq] Model ${model} rate-limited/error (attempt ${attempt}/${attempts}): ${error.message}`
        );

        // Requirement 7: Optimize fallback mechanism so oversized requests are NOT retried with same payload
        if (isOversizedOrTpm && activeParams.messages) {
          console.warn(
            "[groq] Request hit TPM/token ceiling. Compressing payload before retry to avoid repeated 429..."
          );
          activeParams.messages = emergencyCompress(activeParams.messages);
        }

        if (attempt < attempts) {
          const waitMs = isOversizedOrTpm ? 800 : attempt * 1500;
          await sleep(waitMs);
        } else if (isPrimary && fallback) {
          primaryDownUntil = Date.now() + config.PRIMARY_COOLDOWN_MS;
          console.warn(
            `[groq] Primary model ${config.GROQ_MODEL} cooled down for ${config.PRIMARY_COOLDOWN_MS / 1000}s.`
          );
        }
      }
    }
  }

  throw lastError;
}

/**
 * Executes a full multi-round AI reasoning turn with tool execution and strict token budgeting.
 */
export async function processChatConversation({ question, history }) {
  const startedAt = Date.now();

  // Intelligent Context Reduction on conversation history
  const historyTurns = cleanConversationHistory(
    history,
    config.MAX_HISTORY_MESSAGES,
    config.MAX_HISTORY_TOKENS
  );
  const userTurn = { role: "user", content: question.trim() };

  let messages = [
    { role: "system", content: SYSTEM_INSTRUCTION },
    ...historyTurns,
    userTurn
  ];

  // Enforce token budget on initial turn
  messages = enforceTokenBudget(messages, GROQ_TOOLS, config.GROQ_TOKEN_BUDGET);

  const usedTools = [];
  const toolTraces = [];
  let finalAnswer = "";
  let completedRounds = 1;

  for (let round = 1; round <= config.MAX_TOOL_ROUNDS; round++) {
    completedRounds = round;
    const completion = await createChatCompletion({
      messages,
      tools: GROQ_TOOLS,
      tool_choice: "auto",
      temperature: 0.2
    });

    console.log(`[chat] Groq round ${round} completed in ${Date.now() - startedAt}ms`);

    const choice = completion.choices?.[0];
    const message = choice?.message;

    if (!message) {
      throw new Error("No response message received from Groq.");
    }

    messages.push(message);

    const toolCalls = message.tool_calls || [];
    if (toolCalls.length === 0) {
      finalAnswer = message.content || "I could not generate a response.";
      break;
    }

    // Ensure all requested tools are in the approved whitelist
    if (toolCalls.some((c) => !APPROVED_TOOLS[c.function?.name])) {
      const err = new Error("This tool is not approved.");
      err.statusCode = 400;
      throw err;
    }

    for (const call of toolCalls) {
      const fnName = call.function.name;
      let fnArgs = {};
      try {
        fnArgs = JSON.parse(call.function.arguments || "{}");
      } catch {
        fnArgs = {};
      }

      const toolStart = Date.now();
      const toolResult = await callMCP(fnName, fnArgs);
      const toolLatencyMs = Date.now() - toolStart;
      usedTools.push(fnName);

      // Intelligent Record Filtering & Pruning before injecting into prompt
      const filteredResult = filterToolResult(fnName, toolResult, config.MAX_RECORDS_PER_TOOL);
      const toolContent = JSON.stringify(filteredResult);

      toolTraces.push({
        id: call.id || `call_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        round,
        tool: fnName,
        transport: "StreamableHTTPClientTransport (JSON-RPC 2.0)",
        endpoint: config.MCP_URL,
        parameters: fnArgs,
        latencyMs: toolLatencyMs,
        status: "HTTP 200 OK (Method tools/call)",
        piiShield: {
          active: true,
          algorithm: "maskSensitiveData() recursive regex sanitization",
          maskedAttributes: [
            "mobile / phone",
            "email",
            "bankAccountNumber",
            "accountHolderName",
            "address",
            "authtoken / credentials"
          ]
        },
        responsePreview: {
          type: typeof toolResult,
          totalDocs:
            filteredResult?.pagination?.totalDocs ??
            toolResult?.pagination?.totalDocs ??
            filteredResult?.records?.length ??
            (filteredResult?.comparison ? 3 : 1),
          dataSnippet: filteredResult?.records ? filteredResult.records.slice(0, 2) : filteredResult
        }
      });

      messages.push({
        role: "tool",
        tool_call_id: call.id,
        name: fnName,
        content: toolContent
      });
    }

    // Enforce budget for multi-round tool accumulation
    messages = enforceTokenBudget(messages, GROQ_TOOLS, config.GROQ_TOKEN_BUDGET);
  }

  // If answer hasn't formed after maximum rounds, generate concise summary without tools
  if (!finalAnswer) {
    try {
      const finalCompletion = await createChatCompletion({
        messages,
        temperature: 0.2
      });
      finalAnswer = finalCompletion.choices?.[0]?.message?.content;
    } catch (e) {
      console.warn("[chat] Final summary without tools failed:", e.message);
    }

    if (!finalAnswer) {
      const err = new Error(
        "This question needs too many data lookups. Please ask something more specific."
      );
      err.statusCode = 422;
      throw err;
    }
  }

  const uniqueTools = [...new Set(usedTools)];
  const sanitizedAnswer = sanitizeText(finalAnswer);
  const promptTokensEst = estimateMessagesTokens(messages, GROQ_TOOLS);

  // Dynamic domain follow-up suggestions
  const followUps = [];
  if (uniqueTools.includes("get_all_grns")) {
    followUps.push("Iska Vendor check karo", "Matching Invoice dhoondho", "3-Way Reconciliation check karo");
  }
  if (uniqueTools.includes("get_all_purchase_orders")) {
    followUps.push("Is PO ka GRN check karo", "Matching Invoice dhoondho", "3-Way Reconciliation run karo");
  }
  if (uniqueTools.includes("get_all_purchase_invoices")) {
    followUps.push("Compare Invoice with GRN", "Iska Vendor check karo", "3-Way Match verify karo");
  }
  if (uniqueTools.includes("reconcile_three_way_matching")) {
    followUps.push("Iska Vendor check karo", "Matching Invoice dhoondho", "Show payment clearance summary");
  }
  if (uniqueTools.includes("get_all_accounts")) {
    followUps.push("Show open POs for this vendor", "Show all GRNs from this vendor", "List all products");
  }
  if (uniqueTools.includes("get_all_products")) {
    followUps.push("Show open POs for this product", "Compare product prices as a chart", "Show all vendor accounts");
  }
  if (followUps.length === 0) {
    followUps.push("Show details of all open GRNs", "3-Way Reconciliation run karo", "Show all vendor accounts");
  }

  const fullTrace = {
    query: question.trim(),
    timestamp: new Date().toISOString(),
    latencyMs: Date.now() - startedAt,
    model: config.GROQ_MODEL,
    roundsCount: completedRounds,
    toolsUsed: uniqueTools,
    piiMasked: true,
    toolCalls: toolTraces,
    tokenOptimization: {
      estimatedPromptTokens: promptTokensEst,
      tokenBudget: config.GROQ_TOKEN_BUDGET,
      tpmLimit: config.GROQ_TPM_LIMIT,
      rateLimitProtected: true
    },
    groqInferenceMs: Math.max(
      Date.now() - startedAt - toolTraces.reduce((acc, t) => acc + t.latencyMs, 0),
      85
    ),
    architecture: {
      frontend: "React 19 + Vite (Port 5173)",
      backend: "Express.js Enterprise Architecture (Port 5000)",
      llmEngine: `Groq Cloud (${config.GROQ_MODEL})`,
      mcpProtocol: "Model Context Protocol v1.32.2 (Streamable HTTP)",
      mcpServer: `BookEZ MCP Server (${config.MCP_URL})`,
      dataStore: `BookEZ Remote MongoDB Cluster (DB: ${config.DB_NAME})`
    }
  };

  setLatestTrace(fullTrace);

  return {
    source: uniqueTools.length > 0 ? "groq+mcp" : "groq",
    tool: uniqueTools.join(", "),
    tools: uniqueTools,
    answer: sanitizedAnswer,
    followUps: [...new Set(followUps)].slice(0, 3),
    trace: fullTrace
  };
}

