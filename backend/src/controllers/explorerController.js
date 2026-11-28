import { callMCP } from "../services/mcpService.js";
import { normalizeRecordList } from "../services/normalizationService.js";
import { config } from "../config/env.js";

/**
 * Controller for GET /api/explorer (Module records explorer with normalization)
 */
export async function getExplorerRecords(req, res, next) {
  try {
    const type = req.query.type || "purchaseOrders";

    const toolMap = {
      grns: { tool: "get_all_grns", args: { limit: 100, status: "" } },
      purchaseOrders: { tool: "get_all_purchase_orders", args: { limit: 100, status: "" } },
      purchaseInvoices: { tool: "get_all_purchase_invoices", args: { limit: 100, status: "" } },
      accounts: { tool: "get_all_accounts", args: { limit: 100 } },
      products: { tool: "get_all_products", args: { limit: 100 } }
    };

    const target = toolMap[type] || toolMap.purchaseOrders;
    const data = await callMCP(target.tool, target.args);

    const rawRecords = data?.records || data?.items || [];
    const records = normalizeRecordList(rawRecords, type);

    const pagination = data?.pagination || {
      totalDocs: records.length,
      limit: 100,
      offset: 0
    };

    res.json({
      success: true,
      dataSource: "live",
      database: config.DB_NAME,
      type,
      records,
      pagination
    });
  } catch (err) {
    next(err);
  }
}

