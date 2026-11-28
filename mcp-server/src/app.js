import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { handleMcpStreamableRequest } from "./server/transportHandler.js";
import { ALL_MCP_TOOLS } from "./tools/index.js";
import { env } from "./config/env.js";

const app = createMcpExpressApp();

// Main MCP Protocol Endpoint (Streamable HTTP / SSE)
app.post("/mcp", handleMcpStreamableRequest);

// Health & Inspection endpoint
app.get("/health", (req, res) => {
  res.json({
    success: true,
    service: "TaxSoln Enterprise Masters + GRN MCP Server",
    status: "running",
    database: env.DB_NAME,
    toolsRegistered: ALL_MCP_TOOLS.map((t) => t.name)
  });
});

// Explicit method restrictions
app.get("/mcp", (req, res) => {
  res.status(405).json({ error: "Method not allowed. Use POST for MCP JSON-RPC protocol." });
});

app.delete("/mcp", (req, res) => {
  res.status(405).json({ error: "Method not allowed." });
});

export default app;

