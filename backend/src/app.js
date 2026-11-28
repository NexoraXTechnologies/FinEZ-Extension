import express from "express";
import cors from "cors";
import healthRoutes from "./routes/healthRoutes.js";
import apiRouter from "./routes/index.js";
import { requestLogger } from "./middlewares/requestLogger.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const app = express();

// Global Middlewares
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(requestLogger);

// Health check endpoint
app.use(healthRoutes);

// Modular API routes (/api/stats, /api/explorer, /api/chat, etc.)
app.use("/api", apiRouter);

// 404 Route Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint '${req.method} ${req.originalUrl}' not found.`
  });
});

// Centralized Error Handling Middleware
app.use(errorHandler);

export default app;

