import { Router } from "express";
import statsRoutes from "./statsRoutes.js";
import explorerRoutes from "./explorerRoutes.js";
import reconciliationRoutes from "./reconciliationRoutes.js";
import traceRoutes from "./traceRoutes.js";
import voiceRoutes from "./voiceRoutes.js";
import chatRoutes from "./chatRoutes.js";

const apiRouter = Router();

apiRouter.use(statsRoutes);
apiRouter.use(explorerRoutes);
apiRouter.use(reconciliationRoutes);
apiRouter.use(traceRoutes);
apiRouter.use(voiceRoutes);
apiRouter.use(chatRoutes);

export default apiRouter;

