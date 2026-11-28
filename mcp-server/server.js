import app from "./src/app.js";
import { env } from "./src/config/env.js";

const server = app.listen(env.PORT, "127.0.0.1", () => {
  console.log("=====================================================================");
  console.log("        TaxSoln MCP Server (MNC Grade Modular Architecture)");
  console.log("=====================================================================");
  console.log(`🔌 MCP Endpoint:     http://127.0.0.1:${env.PORT}/mcp`);
  console.log(`🩺 Health Check:     http://127.0.0.1:${env.PORT}/health`);
  console.log(`🗄️  Remote ERP DB:    ${env.DB_NAME}`);
  console.log(`🌐 Base Gateway:     ${env.BASE_URL}`);
  console.log("=====================================================================");
});

// Graceful Shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received. Closing MCP server gracefully...");
  server.close(() => {
    console.log("MCP server closed.");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("\nSIGINT received. Shutting down MCP server...");
  server.close(() => {
    process.exit(0);
  });
});
