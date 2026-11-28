import { Router } from "express";
import { transcribeVoice } from "../controllers/voiceController.js";

const router = Router();
router.post("/transcribe", transcribeVoice);

export default router;

