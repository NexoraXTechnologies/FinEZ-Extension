/**
 * Intelligent Token Counting, Context Budgeting & Record Pruning Utility
 * Designed to prevent Groq TPM (Tokens Per Minute) and Request Entity Too Large rate limits.
 */

/**
 * Estimates token count for a text or object.
 * Based on character, whitespace, and punctuation density.
 * English/JSON text typically averages ~3.6 - 3.8 characters per token.
 */
export function estimateTokens(input) {
  if (input === null || input === undefined) return 0;
  const text = typeof input === "string" ? input : JSON.stringify(input);
  if (!text) return 0;
  return Math.ceil(text.length / 3.7);
}

/**
 * Calculates estimated tokens for Groq messages array and tool schemas.
 */
export function estimateMessagesTokens(messages = [], tools = []) {
  let tokens = 0;

  // Overhead per message envelope (<|im_start|>{role}\n{content}<|im_end|>\n)
  for (const msg of messages) {
    tokens += 4; // base message framing
    if (msg.role) tokens += estimateTokens(msg.role);
    if (msg.name) tokens += estimateTokens(msg.name);
    if (msg.content) tokens += estimateTokens(msg.content);
    if (Array.isArray(msg.tool_calls)) {
      for (const call of msg.tool_calls) {
        tokens += 6;
        tokens += estimateTokens(call.id || "");
        tokens += estimateTokens(call.function?.name || "");
        tokens += estimateTokens(call.function?.arguments || "");
      }
    }
  }

  // Schema overhead for tools provided in the request
  if (Array.isArray(tools) && tools.length > 0) {
    tokens += 12; // base tools instruction framing
    for (const t of tools) {
      tokens += estimateTokens(t.function?.name || "");
      tokens += estimateTokens(t.function?.description || "");
      tokens += Math.ceil((JSON.stringify(t.function?.parameters || {}).length) / 4.2);
    }
  }

  return tokens;
}

/**
 * Extracts only essential audit & business fields from a raw MongoDB ERP document.
 * Strips raw internal MongoDB keys (__v, internal IDs, deep audit trails, large binary configs).
 */
export function extractCompactRecord(item, type = "general") {
  if (!item || typeof item !== "object") return item;

  const voucherNo =
    item.pOrdVoucherNumber ||
    item.pInvVoucherNumber ||
    item.grnVoucherNumber ||
    item.voucherNo ||
    item.lhsPoVrNo ||
    item.voucher_no ||
    item.invoiceNo ||
    item.vrNo ||
    item.accountCode ||
    item.productCode ||
    item._id;

  const vendorName =
    item.pOrdVendorName ||
    item.pInvVendorName ||
    item.grnVendorName ||
    item.vendorName ||
    item.accountName ||
    item.partyName ||
    item.productName;

  const date =
    item.pOrdDate ||
    item.pInvDate ||
    item.grnDate ||
    item.date ||
    item.voucherDate ||
    item.createdAt;

  // Extract amount from footer or top-level keys
  const footer = item.pOrdFooter || item.pInvFooter || item.grnFooter;
  let amount = 0;
  if (footer) {
    amount = Number(
      footer.totalNetAmount ||
      footer.netAmount ||
      footer.totalGrossAmount ||
      footer.grossAmount ||
      0
    );
  }
  if (!amount || isNaN(amount)) {
    amount = Number(item.netAmount || item.totalAmount || item.grandTotal || item.amount || 0);
  }

  // Extract quantity
  let quantity = 0;
  if (footer && footer.totalQuantity) {
    quantity = Number(footer.totalQuantity);
  }
  if (!quantity || isNaN(quantity)) {
    quantity = Number(item.totalQuantity || item.quantity || item.qty || 0);
  }

  // Extract compact items preview (max 2 items)
  const body = item.pOrdBody || item.pInvBody || item.grnBody || item.items;
  let itemsSummary = undefined;
  if (Array.isArray(body) && body.length > 0) {
    itemsSummary = body.slice(0, 2).map((row) => ({
      item: row.productName || row.itemName || row.description || "Item",
      qty: Number(row.quantity || row.qty || row.acceptedQuantity || row.billedQty || 0),
      rate: Number(row.rate || row.price || row.purchaseRate || 0),
      amount: Number(row.amount || row.total || 0)
    }));
    if (body.length > 2) {
      itemsSummary.push(`... (+${body.length - 2} more items)`);
    }
  }

  return {
    voucherNo: voucherNo ? String(voucherNo) : undefined,
    vendorOrName: vendorName ? String(vendorName) : undefined,
    date: date ? String(date).slice(0, 10) : undefined,
    amount: !isNaN(amount) && amount > 0 ? Number(amount.toFixed(2)) : undefined,
    quantity: !isNaN(quantity) && quantity > 0 ? quantity : undefined,
    status: item.status || item.approvalStatus || (item.isAutoPost ? "AutoPosted" : undefined),
    items: itemsSummary
  };
}

/**
 * Specifically filters 3-Way Reconciliation result down to executive summary
 * and a compact sample of cases instead of thousands of raw MongoDB records.
 */
export function filterReconciliationRecord(data, maxCases = 4) {
  if (!data || typeof data !== "object") return data;

  const pos = data.details?.purchaseOrders || [];
  const grns = data.details?.grns || [];
  const invoices = data.details?.purchaseInvoices || [];

  return {
    reconciliationStatus: data.reconciliationStatus,
    statusBadge: data.statusBadge,
    recommendation: data.recommendation,
    qtyVariance: data.qtyVariance ?? 0,
    amountVariance: data.amountVariance ?? 0,
    comparison: data.comparison || [],
    documentCounts: {
      purchaseOrdersCount: pos.length,
      grnsCount: grns.length,
      invoicesCount: invoices.length
    },
    sampleRecords: {
      purchaseOrders: pos.slice(0, maxCases).map((p) => extractCompactRecord(p, "po")),
      grns: grns.slice(0, maxCases).map((g) => extractCompactRecord(g, "grn")),
      purchaseInvoices: invoices.slice(0, maxCases).map((i) => extractCompactRecord(i, "inv"))
    },
    _note: "Compact executive summary for 3-way match. Use comparison metrics for the table."
  };
}

/**
 * Filters any MCP tool output before injecting into LLM context.
 * Drastically reduces payload from ~15,000 tokens to ~300-800 tokens.
 */
export function filterToolResult(fnName, rawResult, maxRecords = 5) {
  if (!rawResult || typeof rawResult !== "object") {
    return rawResult;
  }

  if (fnName === "reconcile_three_way_matching") {
    return filterReconciliationRecord(rawResult, maxRecords);
  }

  // Handle standard MongoDB Paginated API response structure
  const records = rawResult.records || rawResult.items || rawResult.data;
  if (Array.isArray(records)) {
    const totalDocs = rawResult.pagination?.totalDocs ?? records.length;
    const compactRecords = records
      .slice(0, maxRecords)
      .map((r) => extractCompactRecord(r, fnName));

    return {
      success: rawResult.success ?? true,
      pagination: {
        totalDocs,
        returnedInPrompt: compactRecords.length,
        hasMore: totalDocs > compactRecords.length
      },
      records: compactRecords,
      _instruction:
        totalDocs > compactRecords.length
          ? `Showing top ${compactRecords.length} records. Total count in database is ${totalDocs} (use totalDocs for count questions).`
          : undefined
    };
  }

  // Other structured responses
  return rawResult;
}

/**
 * Intelligently cleans and prunes conversation history.
 * Strips previous large markdown tables or excessive message count to conserve budget.
 */
export function cleanConversationHistory(history, maxMessages = 4, maxTokens = 800) {
  if (!Array.isArray(history)) return [];

  const turns = history
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.text === "string" &&
        m.text.trim()
    )
    .slice(-maxMessages)
    .map((m) => {
      let text = m.text.trim();

      // If an assistant message contains a massive markdown table, compress it in history
      if (m.role === "assistant" && text.includes("|") && text.length > 800) {
        const lines = text.split("\n");
        const tableLines = lines.filter((l) => l.trim().startsWith("|"));
        if (tableLines.length > 5) {
          // Keep first 3 rows of table and summarize
          const nonTableLines = lines.filter((l) => !l.trim().startsWith("|"));
          text = [
            ...nonTableLines.slice(0, 3),
            tableLines.slice(0, 3).join("\n"),
            `| ... (+${tableLines.length - 3} rows summarized) |`,
            ...nonTableLines.slice(3)
          ].join("\n");
        }
      }

      return {
        role: m.role === "assistant" ? "assistant" : "user",
        content: text.slice(0, 1500).replace(/BookEz/gi, "BookEZ")
      };
    });

  // Ensure conversation history starts with a user turn
  while (turns.length > 0 && turns[0].role !== "user") {
    turns.shift();
  }

  // Enforce cumulative history token ceiling
  while (turns.length > 2 && estimateMessagesTokens(turns) > maxTokens) {
    // Drop the oldest pair (user + assistant)
    turns.shift();
    if (turns.length > 0 && turns[0].role === "assistant") {
      turns.shift();
    }
  }

  return turns;
}

/**
 * Enforces a strict token budget on the full messages payload.
 * If total tokens exceed tokenBudget, dynamically prunes content.
 */
export function enforceTokenBudget(messages, tools = [], tokenBudget = 3800) {
  let currentTokens = estimateMessagesTokens(messages, tools);
  if (currentTokens <= tokenBudget) {
    return messages;
  }

  console.warn(
    `[tokenOptimizer] Payload estimated at ${currentTokens} tokens. Enforcing budget limit of ${tokenBudget}...`
  );

  const pruned = [...messages];

  // Pass 1: Prune any tool result message that has a large payload
  for (let i = 0; i < pruned.length; i++) {
    const msg = pruned[i];
    if (msg.role === "tool" && typeof msg.content === "string" && msg.content.length > 1200) {
      try {
        const parsed = JSON.parse(msg.content);
        if (Array.isArray(parsed.records) && parsed.records.length > 2) {
          parsed.records = parsed.records.slice(0, 2);
          parsed._notice = `Pruned to 2 sample items to maintain strict token budget. Total database records: ${parsed.pagination?.totalDocs || 2}.`;
          pruned[i] = { ...msg, content: JSON.stringify(parsed) };
        } else if (parsed.sampleRecords) {
          parsed.sampleRecords.purchaseOrders = parsed.sampleRecords.purchaseOrders?.slice(0, 2);
          parsed.sampleRecords.grns = parsed.sampleRecords.grns?.slice(0, 2);
          parsed.sampleRecords.purchaseInvoices = parsed.sampleRecords.purchaseInvoices?.slice(0, 2);
          pruned[i] = { ...msg, content: JSON.stringify(parsed) };
        }
      } catch {
        pruned[i] = { ...msg, content: msg.content.slice(0, 800) + "... [truncated for token budget]" };
      }
    }
  }

  currentTokens = estimateMessagesTokens(pruned, tools);
  if (currentTokens <= tokenBudget) {
    return pruned;
  }

  // Pass 2: Remove intermediate conversation turns if still over budget (keep system prompt & latest query)
  const systemMsg = pruned.find((m) => m.role === "system");
  const toolMsgs = pruned.filter((m) => m.role === "tool" || m.tool_calls);
  const userTurn = pruned.filter((m) => m.role === "user").pop();

  const minimalMessages = [];
  if (systemMsg) minimalMessages.push(systemMsg);
  if (userTurn) minimalMessages.push(userTurn);
  minimalMessages.push(...toolMsgs);

  const finalTokens = estimateMessagesTokens(minimalMessages, tools);
  console.log(`[tokenOptimizer] Pruned payload down to ${finalTokens} tokens.`);
  return minimalMessages;
}

/**
 * Emergency compression triggered on 413 or 429 rate limit responses.
 * Never retry with the same oversized payload.
 */
export function emergencyCompress(messages) {
  console.warn("[tokenOptimizer] Applying emergency compression for rate-limit recovery...");
  const systemMsg = messages.find((m) => m.role === "system");
  const userMsg = [...messages].reverse().find((m) => m.role === "user");
  const toolMsgs = messages.filter((m) => m.role === "tool");

  const compressed = [];

  // 1. Keep concise system instruction
  if (systemMsg) {
    compressed.push({
      role: "system",
      content:
        "You are BookEZ AI. Answer concisely with a Markdown table. Do not exceed token budget."
    });
  }

  // 2. Keep the user question
  if (userMsg) {
    compressed.push({
      role: "user",
      content: userMsg.content.slice(0, 500)
    });
  }

  // 3. Keep heavily compressed tool outputs
  for (const tm of toolMsgs) {
    let brief = tm.content;
    try {
      const parsed = JSON.parse(tm.content);
      if (parsed.records) {
        brief = JSON.stringify({
          totalDocs: parsed.pagination?.totalDocs || parsed.records.length,
          topRecords: parsed.records.slice(0, 2)
        });
      } else if (parsed.comparison) {
        brief = JSON.stringify({
          reconciliationStatus: parsed.reconciliationStatus,
          statusBadge: parsed.statusBadge,
          comparison: parsed.comparison
        });
      }
    } catch {
      brief = brief.slice(0, 400);
    }
    compressed.push({
      role: "tool",
      tool_call_id: tm.tool_call_id,
      name: tm.name,
      content: brief
    });
  }

  return compressed;
}
