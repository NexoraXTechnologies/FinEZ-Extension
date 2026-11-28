import Groq from "groq-sdk";
import { config } from "./env.js";

export const groq = new Groq({
  apiKey: config.GROQ_API_KEY || "missing_key"
});

