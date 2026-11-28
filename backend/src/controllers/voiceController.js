import { transcribeAudioBuffer } from "../services/voiceService.js";

/**
 * Controller for POST /api/transcribe (Groq Whisper speech-to-text)
 */
export async function transcribeVoice(req, res, next) {
  try {
    const { audio, mimeType } = req.body;

    if (!audio) {
      return res.status(400).json({
        success: false,
        message: "No audio data provided."
      });
    }

    const text = await transcribeAudioBuffer(audio, mimeType);

    res.json({
      success: true,
      text
    });
  } catch (err) {
    next(err);
  }
}

