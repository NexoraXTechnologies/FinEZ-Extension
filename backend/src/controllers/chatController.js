
import { processChatConversation } from "../services/groqService.js";
import { config } from "../config/env.js";

/**
 * Controller for POST /api/chat
 *
 * Handles:
 * - Groq AI conversation
 * - MCP procurement queries
 * - Approved browser navigation
 * - Account creation proposal preparation
 *
 * IMPORTANT:
 * This controller does not create or save accounts.
 * Account creation is handled separately by the browser extension
 * after explicit user approval.
 */
export async function handleChat(req, res, next) {
  try {
    const { question, history } = req.body || {};

    // -----------------------------------------
    // STEP 1: VALIDATE USER QUESTION
    // -----------------------------------------

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide a valid question (maximum 2000 characters)."
      });
    }

    // -----------------------------------------
    // STEP 2: VALIDATE CONVERSATION HISTORY
    // -----------------------------------------

    if (
      history !== undefined &&
      !Array.isArray(history)
    ) {
      return res.status(400).json({
        success: false,
        message: "Conversation history must be an array."
      });
    }

    // -----------------------------------------
    // STEP 3: CHECK GROQ CONFIGURATION
    // -----------------------------------------

    if (!config.GROQ_API_KEY) {
      return res.status(500).json({
        success: false,
        message:
          "GROQ_API_KEY is missing in backend/.env. Please configure it to continue."
      });
    }

    // -----------------------------------------
    // STEP 4: PROCESS AI REQUEST
    // -----------------------------------------

    const result = await processChatConversation({
      question: question.trim(),
      history: history || []
    });

    // -----------------------------------------
    // STEP 5: PREPARE ACCOUNT CREATION RESPONSE
    // -----------------------------------------

    const accountCreationTask =
      result.accountCreationTask || null;

    // Explicitly ensure that a prepared proposal
    // is never reported as a successfully created account.
    if (accountCreationTask) {
      accountCreationTask.status = "PROPOSAL_READY";
      accountCreationTask.requiresUserApproval = true;
      accountCreationTask.requiresSaveConfirmation = true;
      accountCreationTask.requiresLiveConfirmation = true;
    }

    // -----------------------------------------
    // STEP 6: SEND API RESPONSE
    // -----------------------------------------

    return res.status(200).json({
      success: true,

      source: result.source,
      tool: result.tool,
      tools: result.tools,

      browserActions: result.browserActions || [],

      accountCreationTask,

      answer: result.answer,

      followUps: result.followUps || [],

      trace: result.trace || null
    });

  } catch (err) {
    console.error("[chat-controller] Request failed:", {
      message: err?.message,
      status: err?.status,
      statusCode: err?.statusCode
    });

    // -----------------------------------------
    // RATE LIMIT HANDLING
    // -----------------------------------------

    if (
      err?.status === 429 ||
      /rate limit|tpm|tokens per minute/i.test(
        err?.message || ""
      )
    ) {
      return res.status(429).json({
        success: false,
        isRateLimit: true,
        message:
          "The AI service is currently experiencing high demand (TPM Rate Limit). Please wait a few seconds and try again.",
        retryAfterSec: 5
      });
    }

    // -----------------------------------------
    // PAYLOAD / TOKEN LIMIT HANDLING
    // -----------------------------------------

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

    // -----------------------------------------
    // VALIDATION ERRORS
    // -----------------------------------------

    if (
      err?.statusCode === 400 ||
      err?.status === 400
    ) {
      return res.status(400).json({
        success: false,
        message:
          err.message || "Invalid request. Please check the supplied details."
      });
    }

    // -----------------------------------------
    // OTHER ERRORS
    // -----------------------------------------

    return next(err);
  }
}
