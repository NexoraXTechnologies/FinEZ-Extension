import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAllTools } from "../tools/index.js";

/**
 * Builds and configures a fresh, isolated McpServer instance.
 */
export function createMcpServerInstance() {
  const server = new McpServer({
    name: "taxsoln-masters-grn",
    version: "1.0.0"
  });

  registerAllTools(server);

  return server;
}

