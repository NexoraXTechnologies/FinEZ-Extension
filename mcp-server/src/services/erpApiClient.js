import { env } from "../config/env.js";
import { maskSensitiveData } from "../utils/piiMasker.js";
import { collapseTranslations } from "../utils/translationCollapser.js";

/**
 * Common authorized read-only HTTP GET client for TaxSoln remote MongoDB API.
 * Employs abort timeouts, JSON-only headers, and recursive PII sanitization.
 * 
 * @param {string} path Endpoint path from ENDPOINTS constant
 * @param {object} params Query parameters
 * @returns {Promise<any>} Sanitized API response payload
 */
export async function apiGet(path, params = {}) {
  const url = new URL(`${env.BASE_URL}${path}`);
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== "" && value !== undefined && value !== null) {
      query.set(key, String(value));
    }
  }

  url.search = query.toString();

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "x-db-name": env.DB_NAME,
      authtoken: env.AUTH_TOKEN,
      loginuser: env.LOGIN_USER,
      Accept: "application/json"
    },
    signal: AbortSignal.timeout(20000)
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `API returned HTTP ${response.status} (${response.statusText || "Error"}): ${errorText}`
    );
  }

  const result = await response.json();

  if (result.success !== true) {
    throw new Error(result.message || "API request failed");
  }

  return maskSensitiveData(collapseTranslations(result.data));
}

