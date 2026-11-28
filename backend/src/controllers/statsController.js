import { callMCP } from "../services/mcpService.js";
import { config } from "../config/env.js";

/**
 * Controller for GET /api/stats (Live dashboard KPI counts)
 */
export async function getStats(req, res, next) {
  try {
    const fetchStat = async (tool, args = {}) => {
      try {
        const data = await callMCP(tool, { limit: 1, ...args });
        return data?.pagination?.totalDocs ?? data?.records?.length ?? data?.items?.length ?? 0;
      } catch (e) {
        console.warn(`[stats] Count lookup error for ${tool}:`, e.message);
        return 0;
      }
    };

    const [grns, purchaseOrders, purchaseInvoices, accounts, products] =
      await Promise.all([
        fetchStat("get_all_grns", { status: "" }),
        fetchStat("get_all_purchase_orders", { status: "" }),
        fetchStat("get_all_purchase_invoices", { status: "" }),
        fetchStat("get_all_accounts"),
        fetchStat("get_all_products")
      ]);

    res.json({
      success: true,
      dataSource: "live",
      database: config.DB_NAME,
      stats: {
        grns,
        purchaseOrders,
        purchaseInvoices,
        accounts,
        products,
        discrepancyCount: 0,
        savingsProtected: "₹0"
      }
    });
  } catch (err) {
    next(err);
  }
}

