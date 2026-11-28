import { config } from "../config/env.js";

export function getHealth(req, res) {
  res.json({
    success: true,
    service: "TaxSoln Enterprise Architecture (Groq + MCP: GRN + PO + Invoices + Accounts + Products)",
    status: "running",
    database: config.DB_NAME,
    model: config.GROQ_MODEL,
    hasApiKey: Boolean(config.GROQ_API_KEY)
  });
}

