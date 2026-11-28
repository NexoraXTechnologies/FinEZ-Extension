import { z } from "zod";
import { ENDPOINTS } from "../config/endpoints.js";
import { apiGet } from "../services/erpApiClient.js";
import { textResult, errorResult } from "../utils/responseFormatters.js";

export const productsToolDefinition = {
  name: "get_all_products",
  metadata: {
    title: "Get All Products",
    description:
      "Read-only retrieval of Product Master records from TaxSoln. " +
      "Supports search (by name or code), productType, productColor and pagination (limit/offset). " +
      "Never creates, updates or deletes records. Sensitive fields are masked before returning results.",
    inputSchema: {
      offset: z.number().int().min(0).max(1000000).default(0),
      limit: z.number().int().min(1).max(200).default(200),
      search: z.string().max(100).default(""),
      productType: z.string().max(50).default(""),
      productColor: z.string().max(50).default("")
    }
  },
  handler: async (filters) => {
    try {
      const data = await apiGet(ENDPOINTS.products, {
        offset: filters.offset,
        limit: filters.limit,
        search: filters.search,
        productType: filters.productType,
        productColor: filters.productColor
      });
      return textResult(data);
    } catch (error) {
      return errorResult("product", error);
    }
  }
};

