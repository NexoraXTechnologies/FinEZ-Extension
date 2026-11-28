import { z } from "zod";
import { ENDPOINTS } from "../config/endpoints.js";
import { apiGet } from "../services/erpApiClient.js";
import { textResult, errorResult } from "../utils/responseFormatters.js";

export const purchaseInvoicesToolDefinition = {
  name: "get_all_purchase_invoices",
  metadata: {
    title: "Get All Purchase Invoices",
    description:
      "Read-only retrieval of Purchase Invoices (bills/invoices) from TaxSoln purchase flow. " +
      "Supports status, search (invoice number, vendor), isAutoPost, approvalStatus and pagination. " +
      "Never creates, updates or deletes records. Sensitive fields are masked before returning results.",
    inputSchema: {
      status: z.string().max(30).default(""),
      limit: z.number().int().min(1).max(200).default(100),
      offset: z.number().int().min(0).max(1000000).default(0),
      search: z.string().max(100).default(""),
      isAutoPost: z.string().max(10).default(""),
      approvalStatus: z.string().max(50).default("")
    }
  },
  handler: async (filters) => {
    try {
      const data = await apiGet(ENDPOINTS.purchaseInvoices, {
        status: filters.status,
        limit: filters.limit,
        offset: filters.offset,
        search: filters.search,
        isAutoPost: filters.isAutoPost,
        approvalStatus: filters.approvalStatus
      });
      return textResult(data);
    } catch (error) {
      return errorResult("purchase invoice", error);
    }
  }
};

