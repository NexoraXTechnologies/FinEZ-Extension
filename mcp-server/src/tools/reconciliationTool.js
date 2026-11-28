import { z } from "zod";
import { ENDPOINTS } from "../config/endpoints.js";
import { apiGet } from "../services/erpApiClient.js";
import { executeThreeWayMatch } from "../services/reconciliationEngine.js";
import { textResult, errorResult } from "../utils/responseFormatters.js";

export const reconciliationToolDefinition = {
  name: "reconcile_three_way_matching",
  metadata: {
    title: "3-Way Matching Procurement Reconciliation",
    description:
      "Performs 3-Way Matching reconciliation across Purchase Orders (PO), Goods Receipt Notes (GRN), and Purchase Invoices in TaxSoln. " +
      "Compares Ordered Qty/Amount vs Received Qty/Amount vs Invoiced Qty/Amount. Detects quantity variances, price discrepancies, and determines Payment Clearance status.",
    inputSchema: {
      poNumber: z.string().max(100).default(""),
      grnNumber: z.string().max(100).default(""),
      vendor: z.string().max(100).default(""),
      search: z.string().max(100).default("")
    }
  },
  handler: async (filters) => {
    try {
      const searchTerm =
        filters.poNumber || filters.grnNumber || filters.search || filters.vendor || "";

      const [poRes, grnRes, invRes] = await Promise.allSettled([
        apiGet(ENDPOINTS.purchaseOrders, { search: searchTerm, limit: 10 }),
        apiGet(ENDPOINTS.grns, { search: searchTerm, limit: 10 }),
        apiGet(ENDPOINTS.purchaseInvoices, { search: searchTerm, limit: 10 })
      ]);

      const pos =
        poRes.status === "fulfilled" ? poRes.value?.records || poRes.value?.items || [] : [];
      const grns =
        grnRes.status === "fulfilled" ? grnRes.value?.records || grnRes.value?.items || [] : [];
      const invoices =
        invRes.status === "fulfilled" ? invRes.value?.records || invRes.value?.items || [] : [];

      const matchResult = executeThreeWayMatch({ pos, grns, invoices });

      return textResult(matchResult);
    } catch (error) {
      return errorResult("3-way matching", error);
    }
  }
};

