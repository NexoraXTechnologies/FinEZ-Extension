import { processChatConversation } from "../services/groqService.js";
import { config } from "../config/env.js";

/**
 * Controller for POST /api/chat (Groq multi-round reasoning copilot)
 */
export async function handleChat(req, res, next) {
  try {
    const { question, history } = req.body;

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid question (maximum 2000 characters)."
      });
    }

    if (!config.GROQ_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "GROQ_API_KEY is missing in backend/.env. Please configure it to continue."
      });
    }

    const result = await processChatConversation({ question, history });

    res.json({
      success: true,
      ...result
    });
  } catch (err) {
    if (err?.status === 429 || /rate limit|tpm|tokens per minute/i.test(err?.message || "")) {
      return res.status(429).json({
        success: false,
        isRateLimit: true,
        message:
          "The AI service is currently experiencing high demand (TPM Rate Limit). Please wait a few seconds and try again.",
        retryAfterSec: 5
      });
    }

    if (
      err?.status === 413 ||
      /payload too large|request entity too large|context_length_exceeded/i.test(
        err?.message || ""
      )
    ) {
      return res.status(413).json({
        success: false,
        message:
          "The search returned too many records for the context window. Please specify a more specific vendor, date, or voucher number."
      });
    }

    next(err);
  }
}

