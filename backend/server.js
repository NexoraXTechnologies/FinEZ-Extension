import app from "./src/app.js";
import { config } from "./src/config/env.js";

const server = app.listen(config.PORT, () => {
  console.log("=====================================================================");
  console.log("       TaxSoln AI Copilot & Executive Backend Suite (MNC Grade)");
  console.log("=====================================================================");
  console.log(`🚀 Server Running:    http://localhost:${config.PORT}`);
  console.log(`🩺 Health Endpoint:   http://localhost:${config.PORT}/health`);
  console.log(`🔌 MCP Target URL:    ${config.MCP_URL}`);
  console.log(`🗄️  Active Database:   ${config.DB_NAME}`);
  console.log(`🤖 Primary AI Model:  ${config.GROQ_MODEL}`);
  console.log(`⚡ Fallback Model:    ${config.GROQ_FALLBACK_MODEL}`);
  console.log("=====================================================================");
});

// Graceful Shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received. Closing HTTP server gracefully...");
  server.close(() => {
    console.log("HTTP server closed.");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("\nSIGINT received. Shutting down...");
  server.close(() => {
    process.exit(0);
  });
});
