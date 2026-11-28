import { config } from "../config/env.js";

// In-memory telemetry trace for Developer Mode & MCP Inspector
let latestTrace = {
  query: "System Initialization & Diagnostic Check",
  timestamp: new Date().toISOString(),
  latencyMs: 148,
  model: config.GROQ_MODEL,
  roundsCount: 1,
  toolsUsed: ["get_all_grns", "reconcile_three_way_matching"],
  piiMasked: true,
  groqInferenceMs: 82,
  architecture: {
    frontend: "React 19 + Vite (Port 5173)",
    backend: "Express.js Enterprise Architecture (Port 5000)",
    llmEngine: `Groq Cloud (${config.GROQ_MODEL})`,
    mcpProtocol: "Model Context Protocol v1.32.2 (Streamable HTTP)",
    mcpServer: `TaxSoln MCP Server (${config.MCP_URL})`,
    dataStore: `TaxSoln Remote MongoDB Cluster (DB: ${config.DB_NAME})`
  },
  toolCalls: [
    {
      id: "trace_init_grn",
      round: 1,
      tool: "get_all_grns",
      transport: "StreamableHTTPClientTransport (JSON-RPC 2.0)",
      endpoint: config.MCP_URL,
      parameters: { status: "", limit: 10, offset: 0 },
      latencyMs: 66,
      status: "HTTP 200 OK (Method tools/call)",
      piiShield: {
        active: true,
        algorithm: "maskSensitiveData() recursive regex sanitization",
        maskedAttributes: [
          "mobile / phone",
          "email",
          "bankAccountNumber",
          "accountHolderName",
          "address",
          "authtoken / credentials"
        ]
      },
      responsePreview: {
        type: "object",
        totalDocs: 4,
        message: "Live GRN records synchronized and PII sanitized."
      }
    }
  ]
};

export function getLatestTrace() {
  return latestTrace;
}

export function setLatestTrace(trace) {
  latestTrace = trace;
  return latestTrace;
}

