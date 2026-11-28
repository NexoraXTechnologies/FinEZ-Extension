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
    next(err);
  }
}

