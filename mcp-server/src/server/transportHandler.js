import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServerInstance } from "./mcpServerFactory.js";

/**
 * Handles incoming stateless Streamable HTTP MCP JSON-RPC requests.
 */
export async function handleMcpStreamableRequest(req, res) {
  const server = createMcpServerInstance();

  try {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);

    res.on("close", () => {
      try {
        transport.close();
        server.close();
      } catch (e) {
        // Ignore close warnings
      }
    });
  } catch (error) {
    console.error("[mcp-transport] MCP request processing error:", error?.message || error);

    if (!res.headersSent) {
      res.status(500).json({
        error: "Internal MCP server error"
      });
    }
  }
}

