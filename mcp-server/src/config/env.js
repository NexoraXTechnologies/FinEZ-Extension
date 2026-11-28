import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../../");

dotenv.config({ path: path.resolve(rootDir, ".env") });
dotenv.config();

const BASE_URL = process.env.BASE_URL?.replace(/\/+$/, "");
const AUTH_TOKEN = process.env.AUTH_TOKEN;
const LOGIN_USER = process.env.LOGIN_USER;
const DB_NAME = process.env.DB_NAME;
const PORT = Number(process.env.PORT || 4001);

const requiredConfig = {
  BASE_URL,
  AUTH_TOKEN,
  LOGIN_USER,
  DB_NAME
};

for (const [key, value] of Object.entries(requiredConfig)) {
  if (!value) {
    console.error(`Missing required environment variable in mcp-server/.env: ${key}`);
    process.exit(1);
  }
}

export const env = {
  PORT,
  BASE_URL,
  AUTH_TOKEN,
  LOGIN_USER,
  DB_NAME
};

