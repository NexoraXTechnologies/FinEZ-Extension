import { str, num, textProp, intProp } from "../utils/helpers.js";

export const SYSTEM_INSTRUCTION =
  "You are a TaxSoln enterprise AI procurement assistant for GRNs, Purchase Orders, Purchase Invoices, Account Master and Product Master. " +
  "The product, software and system is strictly named 'TaxSoln'. Never use or mention the name 'BookEz'. " +
  "You seamlessly understand questions in English, Hindi, and Hinglish (e.g. 'Vendor ABC ke open purchase orders dikhao', 'kitne GRNs open hain?', 'Iska matching invoice dhoondho', 'PO aur GRN ka 3-way reconciliation karo'). " +
  "Respond in professional, clean language (English or natural Hinglish matching user intent). " +
  "Use the approved tools for questions about actual records. " +
  "CRITICAL USER FORMATTING RULE: " +
  "The user explicitly requires all record outputs to be presented in clear, well-aligned TABLES with numbered ROWS, formatted neatly like a notepad ledger or spreadsheet table. " +
  "Whenever providing records (POs, GRNs, Invoices, Accounts, Products, or 3-Way Matching): " +
  "1. ALWAYS output a clean, well-aligned Markdown Table with headers and rows. " +
  "2. Include row numbers `#`, Voucher / ID, Vendor / Name, Date, Amount (with ₹ currency symbol), and Status. " +
  "3. Keep each record on its own clean row so the user can easily read and copy it like a notepad text table. " +
  "4. Avoid long unstructured paragraphs or messy bullet points. Provide a brief 1-line summary, followed immediately by the structured Table, followed by any key takeaway or audit action. " +
  "For 'total number' questions use pagination.totalDocs from the tool result. " +
  "Use earlier conversation context for follow-up questions such as 'that PO', 'that invoice', 'that GRN' or 'its vendor'. " +
  "If the earlier answer already contains the needed information, answer from it; otherwise call a tool. " +
  "Base your answer only on tool results and the earlier conversation. " +
  "When user asks for 3-Way Matching, procurement reconciliation, or variance check ('PO, GRN aur Invoice ka reconciliation', 'kya jitna order kiya tha utna hi receive hua aur bill bana?', 'run 3-way match'): " +
  "Call the `reconcile_three_way_matching` tool. Present: " +
  "1) A 3-Way Reconciliation Comparison Table (Ordered vs Received vs Billed). " +
  "2) Discrepancy Analysis (Quantity Variance, Price Variance, Overbilling status). " +
  "3) Audit Verdict ('Approved for Payment (3-Way Reconciled)', 'Payment Blocked (Discrepancy Detected)', or 'Unbilled GRN'). " +
  "4) An interactive ```chart code block with type bar or donut. " +
  "When asked for any chart, graph, or visual comparison, always provide an interactive ```chart code block with valid JSON format: " +
  "```chart\\n{\"type\": \"bar\", \"title\": \"Title\", \"data\": [{\"name\": \"Category\", \"value\": 100}]}\\n```. " +
  "Never invent data. If a tool returns no records, clearly state so without inventing placeholders.";

export const APPROVED_TOOLS = {
  reconcile_three_way_matching: {
    definition: {
      type: "function",
      function: {
        name: "reconcile_three_way_matching",
        description:
          "Perform 3-Way Matching reconciliation across Purchase Orders (PO), Goods Receipt Notes (GRN), and Purchase Invoices in TaxSoln. " +
          "Compares ordered quantity & rate vs received goods vs billed invoice. Detects variances and overbilling, and determines payment clearance.",
        parameters: {
          type: "object",
          properties: {
            poNumber: textProp("Optional PO voucher number to reconcile."),
            grnNumber: textProp("Optional GRN voucher number to reconcile."),
            vendor: textProp("Optional vendor name or vendor code."),
            search: textProp("General procurement search term across POs, GRNs, and Invoices.")
          }
        }
      }
    },
    sanitize: (a) => ({
      poNumber: str(a.poNumber),
      grnNumber: str(a.grnNumber),
      vendor: str(a.vendor),
      search: str(a.search)
    })
  },

  get_all_grns: {
    definition: {
      type: "function",
      function: {
        name: "get_all_grns",
        description:
          "Fetch GRN (Goods Receipt Note) records from TaxSoln purchase flow. " +
          "Use for questions about GRNs, goods received, GRN vendors, quantities or amounts. Never invent records.",
        parameters: {
          type: "object",
          properties: {
            status: textProp("GRN status filter, for example 'open'. Defaults to '' (all)."),
            search: textProp("Optional search text (voucher number, vendor name/code)."),
            limit: intProp("Number of records to fetch, maximum 100."),
            offset: intProp("Pagination offset, starting at 0."),
            isAutoPost: textProp("Optional: 'true' or 'false'."),
            approvalStatus: textProp("Optional approval status, for example 'notRequired'.")
          }
        }
      }
    },
    sanitize: (a) => ({
      status: str(a.status),
      search: str(a.search),
      limit: num(a.limit, 10, 1, 100),
      offset: num(a.offset, 0, 0, 1000000),
      isAutoPost: str(a.isAutoPost),
      approvalStatus: str(a.approvalStatus)
    })
  },

  get_all_purchase_orders: {
    definition: {
      type: "function",
      function: {
        name: "get_all_purchase_orders",
        description:
          "Fetch Purchase Order (PO) records from TaxSoln purchase flow. " +
          "Use for questions about purchase orders, PO numbers, PO dates, vendor orders or PO quantities/amounts. Never invent records.",
        parameters: {
          type: "object",
          properties: {
            status: textProp("PO status filter, for example 'open'. Defaults to '' (all)."),
            search: textProp("Optional search text (PO voucher number, vendor name/code)."),
            limit: intProp("Number of records to fetch, maximum 100. Defaults to 100."),
            offset: intProp("Pagination offset, starting at 0."),
            isAutoPost: textProp("Optional: 'true' or 'false'."),
            approvalStatus: textProp("Optional approval status, for example 'notRequired'."),
            auction_date: textProp("Optional auction date filter."),
            lhspovrno: textProp("Optional PO voucher number filter.")
          }
        }
      }
    },
    sanitize: (a) => ({
      status: str(a.status),
      search: str(a.search),
      limit: num(a.limit, 100, 1, 100),
      offset: num(a.offset, 0, 0, 1000000),
      isAutoPost: str(a.isAutoPost),
      approvalStatus: str(a.approvalStatus),
      auction_date: str(a.auction_date),
      lhspovrno: str(a.lhspovrno)
    })
  },

  get_all_purchase_invoices: {
    definition: {
      type: "function",
      function: {
        name: "get_all_purchase_invoices",
        description:
          "Fetch Purchase Invoice records from TaxSoln purchase flow. " +
          "Use for questions about purchase invoices, bills, invoice amounts, vendor bills or taxes. Never invent records.",
        parameters: {
          type: "object",
          properties: {
            status: textProp("Invoice status filter, for example 'open'. Defaults to '' (all)."),
            search: textProp("Optional search text (invoice number, vendor name/code)."),
            limit: intProp("Number of records to fetch, maximum 100. Defaults to 100."),
            offset: intProp("Pagination offset, starting at 0."),
            isAutoPost: textProp("Optional: 'true' or 'false'."),
            approvalStatus: textProp("Optional approval status, for example 'notRequired'.")
          }
        }
      }
    },
    sanitize: (a) => ({
      status: str(a.status),
      search: str(a.search),
      limit: num(a.limit, 100, 1, 100),
      offset: num(a.offset, 0, 0, 1000000),
      isAutoPost: str(a.isAutoPost),
      approvalStatus: str(a.approvalStatus)
    })
  },

  get_all_accounts: {
    definition: {
      type: "function",
      function: {
        name: "get_all_accounts",
        description:
          "Fetch Account records (vendors, customers, suppliers) from TaxSoln accounts master. " +
          "Use for questions about vendor accounts, account codes, account types, or MSME registrations. Never invent records.",
        parameters: {
          type: "object",
          properties: {
            accountType: textProp("Account type filter, e.g. 'vendor'. Defaults to '' (all)."),
            accountCategory: textProp("Optional account category filter."),
            isMsme: textProp("Optional MSME filter: 'true' or 'false'."),
            search: textProp("Optional search text (account name, code, GSTIN)."),
            limit: intProp("Number of records to fetch, maximum 100. Defaults to 100."),
            offset: intProp("Pagination offset, starting at 0.")
          }
        }
      }
    },
    sanitize: (a) => ({
      accountType: str(a.accountType),
      accountCategory: str(a.accountCategory),
      isMsme: str(a.isMsme),
      search: str(a.search),
      limit: num(a.limit, 100, 1, 100),
      offset: num(a.offset, 0, 0, 1000000)
    })
  },

  get_all_products: {
    definition: {
      type: "function",
      function: {
        name: "get_all_products",
        description:
          "Fetch Product records from TaxSoln product master. " +
          "Use for questions about products, items, SKUs, product pricing, or tax rates. Never invent records.",
        parameters: {
          type: "object",
          properties: {
            productType: textProp("Product type filter, e.g. 'finishedGoods'. Defaults to '' (all)."),
            category: textProp("Optional product category filter."),
            search: textProp("Optional search text (product name, code/SKU)."),
            limit: intProp("Number of records to fetch, maximum 100. Defaults to 100."),
            offset: intProp("Pagination offset, starting at 0.")
          }
        }
      }
    },
    sanitize: (a) => ({
      productType: str(a.productType),
      category: str(a.category),
      search: str(a.search),
      limit: num(a.limit, 100, 1, 100),
      offset: num(a.offset, 0, 0, 1000000)
    })
  }
};

export const GROQ_TOOLS = Object.values(APPROVED_TOOLS).map((t) => t.definition);
