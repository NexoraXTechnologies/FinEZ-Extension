import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { config } from "../config/env.js";
import { APPROVED_TOOLS } from "../config/tools.js";

/**
 * Executes a call to the TaxSoln MCP server over Streamable HTTP transport.
 * @param {string} toolName Name of the approved tool
 * @param {object} rawArgs Raw arguments passed from client or LLM
 * @returns {Promise<any>} Parsed result from MCP server
 */
export async function callMCP(toolName, rawArgs = {}) {
  const tool = APPROVED_TOOLS[toolName];

  if (!tool) {
    throw new Error(`Tool '${toolName}' is not approved.`);
  }

  const client = new Client({
    name: "taxsoln-backend",
    version: "1.0.0"
  });

  const transport = new StreamableHTTPClientTransport(new URL(config.MCP_URL));

  try {
    await client.connect(transport);

    // Confirm that the MCP server exposes the approved tool
    const { tools } = await client.listTools();

    if (!tools.find((t) => t.name === toolName)) {
      throw new Error(`Approved MCP tool is unavailable: ${toolName}`);
    }

    const result = await client.callTool({
      name: toolName,
      arguments: tool.sanitize(rawArgs)
    });

    const text = result.content?.find((c) => c.type === "text")?.text ?? "";

    if (result.isError) {
      throw new Error(text || "MCP tool returned an error.");
    }

    try {
      return JSON.parse(text);
    } catch {
      return { raw: text };
    }
  } finally {
    try {
      await client.close();
    } catch (e) {
      // Ignore close errors
    }
  }
}

