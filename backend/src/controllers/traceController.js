import { getLatestTrace } from "../services/telemetryService.js";

/**
 * Controller for GET /api/trace (Developer Mode & MCP Inspector Telemetry)
 */
export function getTrace(req, res) {
  res.json({
    success: true,
    trace: getLatestTrace()
  });
}

