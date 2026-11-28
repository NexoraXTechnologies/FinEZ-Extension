/**
 * Standard Model Context Protocol (MCP) tool response formatters.
 */
export function textResult(data) {
  return {
    content: [{ type: "text", text: JSON.stringify(data) }]
  };
}

export function errorResult(label, error) {
  console.error(`[mcp-tool] ${label} retrieval failed:`, error?.message || error);

  const isAuthError = /401|invalid credentials|unauthorized/i.test(error?.message || "");
  const hint = isAuthError
    ? "Invalid or expired AUTH_TOKEN. Please update AUTH_TOKEN in mcp-server/.env."
    : "Check API configuration and server logs.";

  return {
    content: [
      {
        type: "text",
        text: `Unable to retrieve ${label} records (${error?.message || "Internal error"}). ${hint}`
      }
    ],
    isError: true
  };
}

