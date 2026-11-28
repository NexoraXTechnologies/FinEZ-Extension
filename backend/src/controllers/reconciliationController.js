import { callMCP } from "../services/mcpService.js";
import { config } from "../config/env.js";

/**
 * Controller for GET /api/reconciliation (3-Way Matching procurement reconciliation)
 */
export async function getReconciliation(req, res, next) {
  try {
    const { search, poNumber, grnNumber, vendor } = req.query;

    const data = await callMCP("reconcile_three_way_matching", {
      search: search || "",
      poNumber: poNumber || "",
      grnNumber: grnNumber || "",
      vendor: vendor || ""
    });

    res.json({
      success: true,
      dataSource: "live",
      database: config.DB_NAME,
      reconciliation: data
    });
  } catch (err) {
    next(err);
  }
}

