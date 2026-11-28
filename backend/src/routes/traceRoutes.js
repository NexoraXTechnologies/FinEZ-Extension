import { Router } from "express";
import { getTrace } from "../controllers/traceController.js";

const router = Router();
router.get("/trace", getTrace);

export default router;

