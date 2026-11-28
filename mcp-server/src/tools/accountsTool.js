import { z } from "zod";
import { ENDPOINTS } from "../config/endpoints.js";
import { apiGet } from "../services/erpApiClient.js";
import { textResult, errorResult } from "../utils/responseFormatters.js";

export const accountsToolDefinition = {
  name: "get_all_accounts",
  metadata: {
    title: "Get All Accounts",
    description:
      "Read-only retrieval of Account Master records (vendors, customers etc.) from TaxSoln. " +
      "Supports search, isMsme, accountCategory, accountType and pagination (limit/offset). " +
      "Never creates, updates or deletes records. Sensitive fields are masked before returning results.",
    inputSchema: {
      offset: z.number().int().min(0).max(1000000).default(0),
      limit: z.number().int().min(1).max(100).default(100),
      search: z.string().max(100).default(""),
      isMsme: z.string().max(10).default(""),
      accountCategory: z.string().max(50).default(""),
      accountType: z.string().max(50).default("")
    }
  },
  handler: async (filters) => {
    try {
      const data = await apiGet(ENDPOINTS.accounts, {
        offset: filters.offset,
        limit: filters.limit,
        search: filters.search,
        isMsme: filters.isMsme,
        accountCategory: filters.accountCategory,
        accountType: filters.accountType
      });
      return textResult(data);
    } catch (error) {
      return errorResult("account", error);
    }
  }
};

