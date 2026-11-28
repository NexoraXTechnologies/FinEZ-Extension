import { config } from "../config/env.js";

export const str = (v) => (typeof v === "string" ? v.trim() : "");

export const num = (v, fallback, min, max) =>
  Math.min(Math.max(Number(v) || fallback, min), max);

export const textProp = (description) => ({ type: "string", description });
export const intProp = (description) => ({ type: "integer", description });

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function isRateLimitOrTemporary(error) {
  const status = error?.status || error?.statusCode;
  const msg = String(error?.message || "");
  return (
    status === 429 ||
    status === 413 ||
    status === 503 ||
    /rate_limit|rate limit|too many requests|tokens per minute|tpm|rpm|requests per minute|quota|capacity|service unavailable|overloaded|request entity too large|payload too large|context_length_exceeded/i.test(
      msg
    )
  );
}

export function buildHistory(history) {
  if (!Array.isArray(history)) return [];

  const turns = history
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.text === "string" &&
        m.text.trim()
    )
    .slice(-config.MAX_HISTORY_MESSAGES)
    .map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.text
        .trim()
        .slice(0, config.MAX_HISTORY_CHARS)
        .replace(/BookEz/gi, "BookEZ")
    }));

  while (turns.length > 0 && turns[0].role !== "user") {
    turns.shift();
  }

  return turns;
}

export function sanitizeText(text) {
  return (text || "")
    .replace(/BookEz/g, "BookEZ")
    .replace(/bookez/gi, "BookEZ");
}

