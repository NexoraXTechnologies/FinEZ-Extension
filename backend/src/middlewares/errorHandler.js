import { isRateLimitOrTemporary } from "../utils/helpers.js";

/**
 * Enterprise global error handling middleware.
 */
export function errorHandler(err, req, res, next) {
  console.error(`[error] ${req.method} ${req.originalUrl}:`, err?.message || err);

  if (isRateLimitOrTemporary(err)) {
    return res.status(429).json({
      success: false,
      message: "The AI service has reached its usage limit. Please try again in a few moments."
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || "Internal server error. Check backend logs.";

  res.status(statusCode).json({
    success: false,
    message
  });
}

