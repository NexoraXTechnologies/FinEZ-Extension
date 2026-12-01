
import { str, num, textProp, intProp } from "../utils/helpers.js";

const ACCOUNT_TYPES = [
  "Cash",
  "Bank",
  "Sale",
  "Purchase",
  "Customer",
  "Vendor",
  "Income",
  "Expense",
  "Asset",
  "Liability",
  "Tds",
  "Equity",
  "Transporter",
  "Customer/Vendor",
  "Taxes"
];

const ACCOUNT_OPTIONAL_FIELDS = {
  accountMobile: 20,
  accountEmail: 254,
  accountCreditLimit: 30,
  accountAddress: 500,
  state: 120,
  city: 120,
  gstNumber: 30,
  linkedProduct: 150
};

export const SYSTEM_INSTRUCTION =
  "You are a BookEZ enterprise AI procurement assistant for GRNs, Purchase Orders, Purchase Invoices, Account Master and Product Master. " +
  "The product, software and system is strictly named 'BookEZ'. Never use or mention the name 'BookEz'. " +
  "You seamlessly understand questions in English, Hindi, and Hinglish. " +
  "Respond in professional, clean language (English or natural Hinglish matching user intent). " +
  "Use the approved tools for questions about actual records. " +
  "You can navigate the user's browser when explicitly asked to open an approved FinEZ environment. " +
  "For requests such as 'Open FinEZ UAT' or 'Open FinEZ Live', call the open_website tool with the matching websiteId. " +
  "Use only websiteId values defined by the open_website tool. Never create, guess, or accept arbitrary destination URLs. " +
  "Do not use browser navigation for general questions about FinEZ or BookEZ. " +

  "CRITICAL USER FORMATTING RULE: " +
  "All record outputs must be presented in clear, well-aligned TABLES with numbered rows. " +
  "Whenever providing records (POs, GRNs, Invoices, Accounts, Products, or 3-Way Matching): " +
  "1. ALWAYS output a clean Markdown Table with headers and rows. " +
  "2. Include row numbers, Voucher / ID, Vendor / Name, Date, Amount (₹), and Status wherever available. " +
  "3. Keep each record on its own row. " +
  "4. Provide a brief summary, followed by the structured Table and key takeaway. " +
  "For total number questions use pagination.totalDocs from the tool result. " +
  "Use earlier conversation context for follow-up questions. " +
  "Base answers only on tool results and earlier conversation. " +
  "Never invent records. If a tool returns no records, clearly state so. " +

  "When user asks for 3-Way Matching or procurement reconciliation, call reconcile_three_way_matching. " +
  "Present a comparison table, discrepancy analysis, audit verdict, and interactive chart when supported. " +
  "Never invent chart data. " +

  "ACCOUNT CREATION WORKFLOW: " +
  "When the user explicitly asks to create one or more accounts in FinEZ Account Master, use prepare_account_creation only when complete required details are supplied for every account. " +
  "Never invent or assume account names, account types, mobile numbers, emails, addresses, states, cities, GST numbers, credit limits, or linked products. " +
  "Account Name and Account Type are mandatory for every account. " +
  "If either required field is missing for any account, ask the user for the missing details. " +
  "Supported Account Types are exactly: Cash, Bank, Sale, Purchase, Customer, Vendor, Income, Expense, Asset, Liability, Tds, Equity, Transporter, Customer/Vendor, Taxes. " +
  "Do not silently correct or guess an invalid Account Type. Ask the user to select a valid type. " +
  "Preserve user-provided optional fields. " +
  "For multiple accounts, prepare one structured record per user-provided account. " +
  "Never create additional records to satisfy a requested count. " +
  "The prepare_account_creation tool only prepares a proposal. It NEVER creates, saves, edits, or deletes an account. " +
  "Never tell the user an account was created merely because a proposal was prepared. " +
  "The browser extension separately handles approval, visible form filling, final Save confirmation, and verification. " +
  "State and City options must be validated against live FinEZ frontend dropdowns. Never hardcode or guess these options. " +
  "Never execute account creation without explicit user approval. " +
  "For FinEZ Live, an additional explicit confirmation is required before saving. ";

export const APPROVED_TOOLS = {
  reconcile_three_way_matching: {
    definition: {
      type: "function",
      function: {
        name: "reconcile_three_way_matching",
        description:
          "Perform 3-Way Matching reconciliation across Purchase Orders, Goods Receipt Notes, and Purchase Invoices. " +
          "Compare ordered quantity and rate against received goods and billed invoice. Detect variances and overbilling.",
        parameters: {
          type: "object",
          properties: {
            poNumber: textProp("Optional PO voucher number."),
            grnNumber: textProp("Optional GRN voucher number."),
            vendor: textProp("Optional vendor name or code."),
            search: textProp("General procurement search term.")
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
          "Fetch GRN records from BookEZ purchase flow. Use for questions about GRNs, goods received, vendors, quantities or amounts.",
        parameters: {
          type: "object",
          properties: {
            status: textProp("GRN status filter."),
            search: textProp("Optional voucher number, vendor name or code."),
            limit: intProp("Number of records, maximum 100."),
            offset: intProp("Pagination offset, starting at 0."),
            isAutoPost: textProp("Optional true or false."),
            approvalStatus: textProp("Optional approval status.")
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
          "Fetch Purchase Order records from BookEZ. Use for questions about purchase orders, vendors, dates, quantities and amounts.",
        parameters: {
          type: "object",
          properties: {
            status: textProp("PO status filter."),
            search: textProp("Optional PO voucher number or vendor name/code."),
            limit: intProp("Number of records, maximum 100."),
            offset: intProp("Pagination offset, starting at 0."),
            isAutoPost: textProp("Optional true or false."),
            approvalStatus: textProp("Optional approval status."),
            auction_date: textProp("Optional auction date filter."),
            lhspovrno: textProp("Optional PO voucher number filter.")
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
          "Fetch Purchase Invoice records from BookEZ. Use for questions about invoices, bills, amounts, vendors and taxes.",
        parameters: {
          type: "object",
          properties: {
            status: textProp("Invoice status filter."),
            search: textProp("Optional invoice number or vendor name/code."),
            limit: intProp("Number of records, maximum 100."),
            offset: intProp("Pagination offset, starting at 0."),
            isAutoPost: textProp("Optional true or false."),
            approvalStatus: textProp("Optional approval status.")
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

  get_all_accounts: {
    definition: {
      type: "function",
      function: {
        name: "get_all_accounts",
        description:
          "Fetch Account records from BookEZ Account Master. Use for questions about vendors, customers, account codes, account types and MSME registrations.",
        parameters: {
          type: "object",
          properties: {
            accountType: textProp("Account type filter."),
            accountCategory: textProp("Optional account category."),
            isMsme: textProp("Optional true or false."),
            search: textProp("Optional account name, code or GSTIN."),
            limit: intProp("Number of records, maximum 100."),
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
      limit: num(a.limit, 10, 1, 100),
      offset: num(a.offset, 0, 0, 1000000)
    })
  },

  get_all_products: {
    definition: {
      type: "function",
      function: {
        name: "get_all_products",
        description:
          "Fetch Product records from BookEZ Product Master. Use for questions about products, SKUs, pricing and tax rates.",
        parameters: {
          type: "object",
          properties: {
            productType: textProp("Product type filter."),
            category: textProp("Optional product category."),
            search: textProp("Optional product name or code/SKU."),
            limit: intProp("Number of records, maximum 100."),
            offset: intProp("Pagination offset, starting at 0.")
          }
        }
      }
    },
    sanitize: (a) => ({
      productType: str(a.productType),
      category: str(a.category),
      search: str(a.search),
      limit: num(a.limit, 10, 1, 100),
      offset: num(a.offset, 0, 0, 1000000)
    })
  }
};

// -----------------------------------------
// ACCOUNT CREATION PLANNING TOOL
// This tool ONLY validates and prepares a proposal.
// It never writes to MCP, API, or database.
// -----------------------------------------

export const ACCOUNT_CREATION_TOOLS = {
  prepare_account_creation: {
    definition: {
      type: "function",
      function: {
        name: "prepare_account_creation",
        description:
          "Prepare a proposal for creating one or more accounts in FinEZ Account Master. " +
          "Use only when the user explicitly requests account creation and supplies complete required details for every account. " +
          "Account Name and Account Type are mandatory. " +
          "This tool only prepares a proposal. It does not save or create accounts.",
        parameters: {
          type: "object",
          properties: {
            accounts: {
              type: "array",
              minItems: 1,
              maxItems: 20,
              items: {
                type: "object",
                properties: {
                  accountName: {
                    type: "string",
                    minLength: 1,
                    maxLength: 120
                  },
                  accountType: {
                    type: "string",
                    enum: ACCOUNT_TYPES
                  },
                  accountMobile: {
                    type: "string",
                    maxLength: 20
                  },
                  accountEmail: {
                    type: "string",
                    maxLength: 254
                  },
                  accountCreditLimit: {
                    type: "string",
                    maxLength: 30
                  },
                  accountAddress: {
                    type: "string",
                    maxLength: 500
                  },
                  state: {
                    type: "string",
                    maxLength: 120
                  },
                  city: {
                    type: "string",
                    maxLength: 120
                  },
                  gstNumber: {
                    type: "string",
                    maxLength: 30
                  },
                  linkedProduct: {
                    type: "string",
                    maxLength: 150
                  }
                },
                required: ["accountName", "accountType"],
                additionalProperties: false
              }
            }
          },
          required: ["accounts"],
          additionalProperties: false
        }
      }
    },

    sanitize: (args) => {
      if (
        !args ||
        !Array.isArray(args.accounts) ||
        args.accounts.length < 1 ||
        args.accounts.length > 20
      ) {
        throw new Error("Provide between 1 and 20 account records.");
      }

      const allowedFields = new Set([
        "accountName",
        "accountType",
        ...Object.keys(ACCOUNT_OPTIONAL_FIELDS)
      ]);

      const accounts = args.accounts.map((account, index) => {
        if (
          !account ||
          typeof account !== "object" ||
          Array.isArray(account)
        ) {
          throw new Error(`Account ${index + 1}: Invalid account data.`);
        }

        for (const field of Object.keys(account)) {
          if (!allowedFields.has(field)) {
            throw new Error(
              `Account ${index + 1}: Unsupported field "${field}".`
            );
          }
        }

        if (
          typeof account.accountName !== "string" ||
          !account.accountName.trim()
        ) {
          throw new Error(
            `Account ${index + 1}: Account Name is required.`
          );
        }

        if (typeof account.accountType !== "string") {
          throw new Error(
            `Account ${index + 1}: Account Type is required.`
          );
        }

        const accountName = account.accountName.trim();
        const accountType = account.accountType.trim();

        if (accountName.length > 120) {
          throw new Error(
            `Account ${index + 1}: Account Name cannot exceed 120 characters.`
          );
        }

        if (!ACCOUNT_TYPES.includes(accountType)) {
          throw new Error(
            `Account ${index + 1}: Invalid Account Type. Allowed types: ${ACCOUNT_TYPES.join(", ")}.`
          );
        }

        const record = {
          accountName,
          accountType
        };

        for (const [field, maxLength] of Object.entries(
          ACCOUNT_OPTIONAL_FIELDS
        )) {
          if (account[field] === undefined || account[field] === null) {
            continue;
          }

          if (typeof account[field] !== "string") {
            throw new Error(
              `Account ${index + 1}: ${field} must be provided as text.`
            );
          }

          const value = account[field].trim();

          if (value.length > maxLength) {
            throw new Error(
              `Account ${index + 1}: ${field} cannot exceed ${maxLength} characters.`
            );
          }

          record[field] = value;
        }

        return record;
      });

      return { accounts };
    }
  }
};

// -----------------------------------------
// APPROVED BROWSER ACTIONS
// Only fixed FinEZ destinations are allowed.
// -----------------------------------------

export const BROWSER_TOOLS = {
  open_website: {
    type: "function",
    function: {
      name: "open_website",
      description:
        "Open an approved FinEZ environment in a new browser tab. " +
        "Use only when the user explicitly asks to open, launch, or navigate to FinEZ UAT or FinEZ Live. " +
        "Do not use for general questions about FinEZ.",
      parameters: {
        type: "object",
        properties: {
          websiteId: {
            type: "string",
            enum: ["finez_uat", "finez_live"],
            description:
              "Use finez_uat for FinEZ UAT, or finez_live for FinEZ Live."
          }
        },
        required: ["websiteId"],
        additionalProperties: false
      }
    }
  }
};

// -----------------------------------------
// GROQ TOOL REGISTRY
// -----------------------------------------

export const GROQ_TOOLS = [
  ...Object.values(APPROVED_TOOLS).map(
    (tool) => tool.definition
  ),

  ...Object.values(ACCOUNT_CREATION_TOOLS).map(
    (tool) => tool.definition
  ),

  ...Object.values(BROWSER_TOOLS)
];
