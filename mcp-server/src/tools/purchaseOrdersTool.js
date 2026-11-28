import { z } from "zod";
import { ENDPOINTS } from "../config/endpoints.js";
import { apiGet } from "../services/erpApiClient.js";
import { textResult, errorResult } from "../utils/responseFormatters.js";

export const purchaseOrdersToolDefinition = {
  name: "get_all_purchase_orders",
  metadata: {
    title: "Get All Purchase Orders",
    description:
      "Read-only retrieval of Purchase Orders (PO) from TaxSoln purchase flow. " +
      "Supports status, search (PO voucher number, vendor), isAutoPost, approvalStatus, auction_date, lhspovrno and pagination. " +
      "Never creates, updates or deletes records. Sensitive fields are masked before returning results.",
    inputSchema: {
      status: z.string().max(30).default(""),
      limit: z.number().int().min(1).max(200).default(100),
      offset: z.number().int().min(0).max(1000000).default(0),
      search: z.string().max(100).default(""),
      isAutoPost: z.string().max(10).default(""),
      approvalStatus: z.string().max(50).default(""),
      auction_date: z.string().max(50).default(""),
      lhspovrno: z.string().max(100).default("")
    }
  },
  handler: async (filters) => {
    try {
      const data = await apiGet(ENDPOINTS.purchaseOrders, {
        status: filters.status,
        limit: filters.limit,
        offset: filters.offset,
        search: filters.search,
        isAutoPost: filters.isAutoPost,
        approvalStatus: filters.approvalStatus,
        auction_date: filters.auction_date,
        lhspovrno: filters.lhspovrno
      });
      return textResult(data);
    } catch (error) {
      return errorResult("purchase order", error);
    }
  }
};

