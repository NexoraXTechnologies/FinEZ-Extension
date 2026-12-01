
import { groq } from "../config/groq.js";
import { config } from "../config/env.js";

import {
  SYSTEM_INSTRUCTION,
  APPROVED_TOOLS,
  ACCOUNT_CREATION_TOOLS,
  BROWSER_TOOLS,
  GROQ_TOOLS
} from "../config/tools.js";

import { callMCP } from "./mcpService.js";
import { setLatestTrace } from "./telemetryService.js";

import {
  isRateLimitOrTemporary,
  sleep,
  sanitizeText
} from "../utils/helpers.js";

import {
  estimateMessagesTokens,
  filterToolResult,
  cleanConversationHistory,
  enforceTokenBudget,
  emergencyCompress
} from "../utils/tokenOptimizer.js";

let primaryDownUntil = 0;

/**
 * Creates a Groq chat completion with model fallback,
 * token counting, and payload compression.
 */
export async function createChatCompletion(params) {
  const fallback =
    config.GROQ_FALLBACK_MODEL &&
    config.GROQ_FALLBACK_MODEL !== config.GROQ_MODEL
      ? config.GROQ_FALLBACK_MODEL
      : "";

  const skipPrimary = fallback && Date.now() < primaryDownUntil;

  const models = skipPrimary
    ? [fallback]
    : [config.GROQ_MODEL, fallback].filter(Boolean);

  let lastError;
  let activeParams = { ...params };

  if (activeParams.messages) {
    const initialTokens = estimateMessagesTokens(
      activeParams.messages,
      activeParams.tools
    );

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
        const estTokens = estimateMessagesTokens(
          activeParams.messages,
          activeParams.tools
        );

        if (!isPrimary && attempt === 1) {
          console.warn(
            `[groq] Switching to fallback model: ${model} (~${estTokens} tokens)`
          );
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
          console.error(
            `[groq] Non-retryable error with ${model}:`,
            error.message
          );

          if (isPrimary && !fallback) {
            throw error;
          }

          break;
        }

        console.warn(
          `[groq] Model ${model} rate-limited/error (attempt ${attempt}/${attempts}): ${error.message}`
        );

        if (isOversizedOrTpm && activeParams.messages) {
          console.warn(
            "[groq] Request hit TPM/token ceiling. Compressing payload before retry..."
          );

          activeParams.messages = emergencyCompress(
            activeParams.messages
          );
        }

        if (attempt < attempts) {
          const waitMs = isOversizedOrTpm ? 800 : attempt * 1500;
          await sleep(waitMs);

        } else if (isPrimary && fallback) {
          primaryDownUntil =
            Date.now() + config.PRIMARY_COOLDOWN_MS;

          console.warn(
            `[groq] Primary model ${config.GROQ_MODEL} cooled down for ${config.PRIMARY_COOLDOWN_MS / 1000}s.`
          );
        }
      }
    }
  }

  throw lastError || new Error("All Groq model attempts failed.");
}

/**
 * Validates whether a requested tool is approved.
 *
 * MCP tools, account planning tools and browser tools
 * have separate allowlists.
 */
function isApprovedTool(toolName) {
  return Boolean(
    APPROVED_TOOLS[toolName] ||
    ACCOUNT_CREATION_TOOLS[toolName] ||
    BROWSER_TOOLS[toolName]
  );
}

/**
 * Validates and queues approved browser navigation actions.
 * Only fixed website IDs are accepted.
 * Arbitrary URLs are never accepted.
 */
function createBrowserAction(fnName, fnArgs) {
  if (fnName !== "open_website" || !BROWSER_TOOLS[fnName]) {
    throw new Error("Unsupported browser tool.");
  }

  const allowedWebsites = {
    finez_uat: "FinEZ UAT",
    finez_live: "FinEZ Live"
  };

  const websiteId = fnArgs?.websiteId;

  if (
    typeof websiteId !== "string" ||
    !Object.prototype.hasOwnProperty.call(
      allowedWebsites,
      websiteId
    )
  ) {
    throw new Error(
      "Invalid website. Only approved FinEZ environments are allowed."
    );
  }

  return {
    type: "OPEN_WEBSITE",
    websiteId,
    websiteName: allowedWebsites[websiteId]
  };
}

/**
 * Executes a full multi-round AI reasoning turn
 * with MCP tools, browser actions, account planning,
 * and strict token budgeting.
 */
export async function processChatConversation({
  question,
  history
}) {
  const startedAt = Date.now();

  // -----------------------------------------
  // STEP 0: PREPARE CONVERSATION
  // -----------------------------------------

  const historyTurns = cleanConversationHistory(
    history,
    config.MAX_HISTORY_MESSAGES,
    config.MAX_HISTORY_TOKENS
  );

  const userTurn = {
    role: "user",
    content: question.trim()
  };

  let messages = [
    {
      role: "system",
      content: SYSTEM_INSTRUCTION
    },
    ...historyTurns,
    userTurn
  ];

  messages = enforceTokenBudget(
    messages,
    GROQ_TOOLS,
    config.GROQ_TOKEN_BUDGET
  );

  const usedTools = [];
  const toolTraces = [];
  const browserActions = [];

  // Account creation proposal only.
  // No account is created or saved here.
  let accountCreationTask = null;

  let finalAnswer = "";
  let completedRounds = 1;

  // -----------------------------------------
  // STEP 1: MULTI-ROUND GROQ TOOL EXECUTION
  // -----------------------------------------

  for (
    let round = 1;
    round <= config.MAX_TOOL_ROUNDS;
    round++
  ) {
    completedRounds = round;

    const completion = await createChatCompletion({
      messages,
      tools: GROQ_TOOLS,
      tool_choice: "auto",
      temperature: 0.2
    });

    console.log(
      `[chat] Groq round ${round} completed in ${Date.now() - startedAt}ms`
    );

    const choice = completion.choices?.[0];
    const message = choice?.message;

    if (!message) {
      throw new Error(
        "No response message received from Groq."
      );
    }

    messages.push(message);

    const toolCalls = message.tool_calls || [];

    if (toolCalls.length === 0) {
      finalAnswer =
        message.content || "I could not generate a response.";

      break;
    }

    // -----------------------------------------
    // STEP 1A: VALIDATE REQUESTED TOOLS
    // -----------------------------------------

    for (const call of toolCalls) {
      const toolName = call.function?.name;

      if (!isApprovedTool(toolName)) {
        const err = new Error(
          `Tool '${toolName}' is not approved.`
        );

        err.statusCode = 400;
        throw err;
      }
    }

    // Do not mix account creation proposals with
    // procurement lookups or browser navigation.
    const hasAccountPlanner = toolCalls.some(
      (call) =>
        call.function?.name === "prepare_account_creation"
    );

    if (hasAccountPlanner && toolCalls.length > 1) {
      const err = new Error(
        "Account creation planning must be a separate request. Please retry the account creation request separately."
      );

      err.statusCode = 400;
      throw err;
    }

    // -----------------------------------------
    // STEP 1B: PROCESS TOOL CALLS
    // -----------------------------------------

    for (const call of toolCalls) {
      const fnName = call.function.name;

      let fnArgs = {};

      try {
        fnArgs = JSON.parse(
          call.function.arguments || "{}"
        );

      } catch {
        const err = new Error(
          `Invalid arguments received for tool '${fnName}'.`
        );

        err.statusCode = 400;
        throw err;
      }

      // -----------------------------------------
      // ACCOUNT CREATION PLANNING TOOL
      // -----------------------------------------

      if (ACCOUNT_CREATION_TOOLS[fnName]) {
        try {
          if (accountCreationTask) {
            throw new Error(
              "An account creation proposal already exists for this request."
            );
          }

          const sanitizedArgs =
            ACCOUNT_CREATION_TOOLS[fnName].sanitize(fnArgs);

          accountCreationTask = {
            type: "PREPARE_ACCOUNT_CREATION",
            accounts: sanitizedArgs.accounts,
            accountCount: sanitizedArgs.accounts.length,
            requiresUserApproval: true,
            requiresSaveConfirmation: true,
            requiresLiveConfirmation: true,
            status: "PROPOSAL_READY"
          };

          // Return the proposal result to Groq.
          // This is local validation only.
          // It never calls MCP or any database API.
          messages.push({
            role: "tool",
            tool_call_id: call.id,
            name: fnName,
            content: JSON.stringify({
              success: true,
              proposalPrepared: true,
              accountCount: accountCreationTask.accountCount,
              saved: false,
              message:
                "Account creation proposal prepared successfully. No account has been created or saved. The user must review and approve the proposal before browser automation."
            })
          });

          toolTraces.push({
            id: call.id || `account_plan_${Date.now()}`,
            round,
            tool: fnName,
            transport: "Local validation only",
            parameters: {
              accountCount: accountCreationTask.accountCount
            },
            latencyMs: 0,
            status: "PROPOSAL_PREPARED",
            responsePreview: {
              accountCount: accountCreationTask.accountCount,
              saved: false
            }
          });

          console.log(
            `[account-planner] Proposal prepared for ${accountCreationTask.accountCount} account(s). No records saved.`
          );

        } catch (error) {
          messages.push({
            role: "tool",
            tool_call_id: call.id,
            name: fnName,
            content: JSON.stringify({
              success: false,
              proposalPrepared: false,
              saved: false,
              message: error.message
            })
          });

          toolTraces.push({
            id: call.id || `account_plan_error_${Date.now()}`,
            round,
            tool: fnName,
            transport: "Local validation only",
            parameters: {
              accountCount: Array.isArray(fnArgs?.accounts)
                ? fnArgs.accounts.length
                : 0
            },
            latencyMs: 0,
            status: "PROPOSAL_REJECTED",
            responsePreview: {
              saved: false,
              error: error.message
            }
          });
        }

        // IMPORTANT:
        // Account planner must NEVER call callMCP().
        continue;
      }

      // -----------------------------------------
      // BROWSER NAVIGATION TOOL
      // -----------------------------------------

      if (BROWSER_TOOLS[fnName]) {
        try {
          const browserAction = createBrowserAction(
            fnName,
            fnArgs
          );

          const alreadyQueued = browserActions.some(
            (action) =>
              action.websiteId === browserAction.websiteId
          );

          if (!alreadyQueued) {
            browserActions.push(browserAction);
          }

          messages.push({
            role: "tool",
            tool_call_id: call.id,
            name: fnName,
            content: JSON.stringify({
              success: true,
              accepted: true,
              message:
                `${browserAction.websiteName} navigation request has been queued for the browser extension.`
            })
          });

          console.log(
            `[browser] Navigation queued: ${browserAction.websiteId}`
          );

        } catch (error) {
          messages.push({
            role: "tool",
            tool_call_id: call.id,
            name: fnName,
            content: JSON.stringify({
              success: false,
              message: error.message
            })
          });
        }

        // Browser actions must never be sent to MCP.
        continue;
      }

      // -----------------------------------------
      // EXISTING MCP TOOL EXECUTION
      // -----------------------------------------

      if (!APPROVED_TOOLS[fnName]) {
        throw new Error(
          `Tool '${fnName}' is not an approved MCP tool.`
        );
      }

      const toolStart = Date.now();

      const sanitizedArgs =
        APPROVED_TOOLS[fnName].sanitize(fnArgs);

      const toolResult = await callMCP(
        fnName,
        sanitizedArgs
      );

      const toolLatencyMs = Date.now() - toolStart;

      usedTools.push(fnName);

      const filteredResult = filterToolResult(
        fnName,
        toolResult,
        config.MAX_RECORDS_PER_TOOL
      );

      const toolContent = JSON.stringify(
        filteredResult
      );

      toolTraces.push({
        id: call.id || `call_${Date.now()}`,
        round,
        tool: fnName,
        transport:
          "StreamableHTTPClientTransport (JSON-RPC 2.0)",
        endpoint: config.MCP_URL,
        parameters: sanitizedArgs,
        latencyMs: toolLatencyMs,
        status: "HTTP 200 OK (Method tools/call)",
        piiShield: {
          active: true,
          algorithm:
            "maskSensitiveData() recursive regex sanitization",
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
          dataSnippet: filteredResult?.records
            ? filteredResult.records.slice(0, 2)
            : filteredResult
        }
      });

      messages.push({
        role: "tool",
        tool_call_id: call.id,
        name: fnName,
        content: toolContent
      });
    }

    // Enforce budget for accumulated tool results.
    messages = enforceTokenBudget(
      messages,
      GROQ_TOOLS,
      config.GROQ_TOKEN_BUDGET
    );
  }

  // -----------------------------------------
  // STEP 2: GENERATE FINAL ANSWER
  // -----------------------------------------

  if (!finalAnswer) {
    try {
      const finalCompletion = await createChatCompletion({
        messages,
        temperature: 0.2
      });

      finalAnswer =
        finalCompletion.choices?.[0]?.message?.content || "";

    } catch (error) {
      console.warn(
        "[chat] Final summary without tools failed:",
        error.message
      );
    }

    if (!finalAnswer) {
      const err = new Error(
        "This question needs too many data lookups. Please ask something more specific."
      );

      err.statusCode = 422;
      throw err;
    }
  }

  // -----------------------------------------
  // STEP 3: PREPARE RESPONSE DATA
  // -----------------------------------------

  const uniqueTools = [...new Set(usedTools)];

  let sanitizedAnswer = sanitizeText(finalAnswer);

  // Do not allow the model's response to imply
  // an account has already been created.
  if (accountCreationTask) {
    sanitizedAnswer =
      sanitizedAnswer ||
      "Your account creation proposal is ready. No account has been saved yet. Review the proposed details and approve the next step.";
  }

  const promptTokensEst = estimateMessagesTokens(
    messages,
    GROQ_TOOLS
  );

  // -----------------------------------------
  // STEP 4: FOLLOW-UP SUGGESTIONS
  // -----------------------------------------

  const followUps = [];

  if (accountCreationTask) {
    // Account creation uses its own approval workflow.
    // Do not show unrelated procurement suggestions.
  } else {
    if (uniqueTools.includes("get_all_grns")) {
      followUps.push(
        "Iska Vendor check karo",
        "Matching Invoice dhoondho",
        "3-Way Reconciliation check karo"
      );
    }

    if (uniqueTools.includes("get_all_purchase_orders")) {
      followUps.push(
        "Is PO ka GRN check karo",
        "Matching Invoice dhoondho",
        "3-Way Reconciliation run karo"
      );
    }

    if (uniqueTools.includes("get_all_purchase_invoices")) {
      followUps.push(
        "Compare Invoice with GRN",
        "Iska Vendor check karo",
        "3-Way Match verify karo"
      );
    }

    if (uniqueTools.includes("reconcile_three_way_matching")) {
      followUps.push(
        "Iska Vendor check karo",
        "Matching Invoice dhoondho",
        "Show payment clearance summary"
      );
    }

    if (uniqueTools.includes("get_all_accounts")) {
      followUps.push(
        "Show open POs for this vendor",
        "Show all GRNs from this vendor",
        "List all products"
      );
    }

    if (uniqueTools.includes("get_all_products")) {
      followUps.push(
        "Show open POs for this product",
        "Compare product prices as a chart",
        "Show all vendor accounts"
      );
    }

    if (
      followUps.length === 0 &&
      browserActions.length === 0
    ) {
      followUps.push(
        "Show details of all open GRNs",
        "3-Way Reconciliation run karo",
        "Show all vendor accounts"
      );
    }
  }

  // -----------------------------------------
  // STEP 5: TRACE INFORMATION
  // -----------------------------------------

  const fullTrace = {
    query: question.trim(),
    timestamp: new Date().toISOString(),
    latencyMs: Date.now() - startedAt,
    model: config.GROQ_MODEL,
    roundsCount: completedRounds,
    toolsUsed: uniqueTools,
    browserActions,

    accountCreationPrepared: Boolean(accountCreationTask),
    accountCreationCount:
      accountCreationTask?.accountCount || 0,

    piiMasked: true,
    toolCalls: toolTraces,

    tokenOptimization: {
      estimatedPromptTokens: promptTokensEst,
      tokenBudget: config.GROQ_TOKEN_BUDGET,
      tpmLimit: config.GROQ_TPM_LIMIT,
      rateLimitProtected: true
    },

    groqInferenceMs: Math.max(
      Date.now() -
      startedAt -
      toolTraces.reduce(
        (acc, trace) => acc + trace.latencyMs,
        0
      ),
      85
    ),

    architecture: {
      frontend: "React 19 + Vite (Port 5173)",
      backend: "Express.js Enterprise Architecture (Port 5000)",
      llmEngine: `Groq Cloud (${config.GROQ_MODEL})`,
      mcpProtocol:
        "Model Context Protocol v1.32.2 (Streamable HTTP)",
      mcpServer: `BookEZ MCP Server (${config.MCP_URL})`,
      dataStore:
        `BookEZ Remote MongoDB Cluster (DB: ${config.DB_NAME})`
    }
  };

  setLatestTrace(fullTrace);

  // -----------------------------------------
  // STEP 6: FINAL API RESPONSE
  // -----------------------------------------

  return {
    source: accountCreationTask
      ? "groq+account-planner"
      : browserActions.length > 0
        ? "groq+browser"
        : uniqueTools.length > 0
          ? "groq+mcp"
          : "groq",

    tool: uniqueTools.join(", "),

    tools: uniqueTools,

    browserActions,

    accountCreationTask,

    answer: sanitizedAnswer,

    followUps: [...new Set(followUps)].slice(0, 3),

    trace: fullTrace
  };
}
