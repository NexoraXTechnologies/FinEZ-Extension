import { Router } from "express";
import { getExplorerRecords } from "../controllers/explorerController.js";

const router = Router();
router.get("/explorer", getExplorerRecords);

export default router;

