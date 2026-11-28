import { toFile } from "groq-sdk";
import { groq } from "../config/groq.js";
import { config } from "../config/env.js";

/**
 * Transcribes base64 audio using Groq whisper-large-v3-turbo.
 */
export async function transcribeAudioBuffer(base64Audio, mimeType = "audio/webm") {
  if (!config.GROQ_API_KEY) {
    const err = new Error("GROQ_API_KEY is not configured in backend/.env");
    err.statusCode = 500;
    throw err;
  }

  const buffer = Buffer.from(base64Audio, "base64");
  const file = await toFile(buffer, "recording.webm", {
    type: mimeType || "audio/webm"
  });

  const startedAt = Date.now();
  console.log(`[voice] Transcribing ${buffer.length} bytes via whisper-large-v3-turbo...`);

  const transcription = await groq.audio.transcriptions.create({
    file,
    model: "whisper-large-v3-turbo",
    response_format: "json",
    temperature: 0.0,
    prompt:
      "TaxSoln ERP voice query: Goods Receipt Note, GRN, Purchase Order, PO, Purchase Invoice, Invoice, Vendor ABC, Account Master, Product Master, 3-Way Matching, reconciliation, rate, quantity, amount, GST, open records, voucher number, Hindi and English."
  });

  console.log(
    `[voice] Transcription completed in ${Date.now() - startedAt}ms: "${transcription.text}"`
  );

  return transcription.text ? transcription.text.trim() : "";
}

