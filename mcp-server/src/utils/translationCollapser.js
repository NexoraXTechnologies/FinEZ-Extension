/**
 * Collapses multilingual dictionaries ({ en: '...', hi: '...', gu: '...' })
 * into concise English strings to save context tokens for LLM reasoning.
 */
export function collapseTranslations(value) {
  if (Array.isArray(value)) {
    return value.map(collapseTranslations);
  }

  if (value && typeof value === "object") {
    const keys = Object.keys(value);

    if (
      typeof value.en === "string" &&
      keys.length > 1 &&
      keys.every((k) => /^[a-z]{2}$/.test(k))
    ) {
      return value.en;
    }

    const result = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = collapseTranslations(item);
    }
    return result;
  }

  return value;
}

