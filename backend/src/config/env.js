import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../../");

dotenv.config({ path: path.resolve(rootDir, ".env") });
dotenv.config();

export const config = {
  PORT: process.env.PORT || 5000,
  MCP_URL: process.env.MCP_URL || "http://127.0.0.1:4001/mcp",
  GROQ_API_KEY: process.env.GROQ_API_KEY || "",
  GROQ_MODEL: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
  GROQ_FALLBACK_MODEL: process.env.GROQ_FALLBACK_MODEL || "openai/gpt-oss-20b",
  DB_NAME: process.env.DB_NAME || "9579486979",
  MAX_TOOL_ROUNDS: 3,
  PRIMARY_COOLDOWN_MS: 2 * 60 * 1000, // 2 minutes
  GROQ_TPM_LIMIT: Number(process.env.GROQ_TPM_LIMIT) || 8000,
  GROQ_TOKEN_BUDGET: Number(process.env.GROQ_TOKEN_BUDGET) || 3500,
  MAX_RECORDS_PER_TOOL: Number(process.env.MAX_RECORDS_PER_TOOL) || 5,
  MAX_HISTORY_MESSAGES: Number(process.env.MAX_HISTORY_MESSAGES) || 4,
  MAX_HISTORY_TOKENS: Number(process.env.MAX_HISTORY_TOKENS) || 800,
  MAX_HISTORY_CHARS: 1500
};

if (!config.GROQ_API_KEY) {
  console.warn(
    "⚠️ WARNING: GROQ_API_KEY is missing in backend/.env. Please add it from https://console.groq.com/keys"
  );
}

