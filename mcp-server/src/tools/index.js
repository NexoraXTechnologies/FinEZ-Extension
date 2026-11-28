import { grnToolDefinition } from "./grnTool.js";
import { accountsToolDefinition } from "./accountsTool.js";
import { productsToolDefinition } from "./productsTool.js";
import { purchaseOrdersToolDefinition } from "./purchaseOrdersTool.js";
import { purchaseInvoicesToolDefinition } from "./purchaseInvoicesTool.js";
import { reconciliationToolDefinition } from "./reconciliationTool.js";

/**
 * Complete list of registered TaxSoln MCP Tools.
 */
export const ALL_MCP_TOOLS = [
  grnToolDefinition,
  accountsToolDefinition,
  productsToolDefinition,
  purchaseOrdersToolDefinition,
  purchaseInvoicesToolDefinition,
  reconciliationToolDefinition
];

/**
 * Registers all tools onto an McpServer instance.
 * @param {import("@modelcontextprotocol/sdk/server/mcp.js").McpServer} mcpServer
 */
export function registerAllTools(mcpServer) {
  for (const tool of ALL_MCP_TOOLS) {
    mcpServer.registerTool(tool.name, tool.metadata, tool.handler);
  }
}

