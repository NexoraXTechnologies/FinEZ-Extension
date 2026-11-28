import { Router } from "express";
import { getReconciliation } from "../controllers/reconciliationController.js";

const router = Router();
router.get("/reconciliation", getReconciliation);

export default router;

