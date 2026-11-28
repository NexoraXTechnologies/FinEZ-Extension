export const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export const REQUEST_TIMEOUT_MS = 180000;
export const HISTORY_LIMIT = 8;
export const HEALTH_CHECK_INTERVAL_MS = 30000;

export const DEFAULT_SUGGESTIONS = [
  "Vendor ABC ke open purchase orders dikhao",
  "PO, GRN aur Invoice ka 3-way reconciliation karo",
  "Show details of all open GRNs",
  "Iska matching invoice dhoondho",
  "Show product price comparison as a chart",
  "Show all vendor accounts"
];

export const SUGGESTIONS = DEFAULT_SUGGESTIONS;
