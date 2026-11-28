/**
 * Formats a number to Indian Rupee (INR) currency representation.
 */
export function formatCurrency(amount = 0) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString("en-IN")}`;
}

/**
 * Formats date strings to clean localized Indian date format.
 */
export function formatDate(dateString) {
  if (!dateString || dateString === "—") return "—";
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return String(dateString).split("T")[0];
    return d.toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  } catch {
    return String(dateString);
  }
}

/**
 * Truncates string text safely.
 */
export function truncate(text = "", maxLen = 30) {
  if (!text) return "";
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

