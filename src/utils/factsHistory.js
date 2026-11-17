export const FACTS_HISTORY_KEY = 'quizFactsHistory';

/**
 * Parse the stored fact history. Anything that is not an array of objects with
 * a string `fact` is treated as corrupt and replaced with an empty history.
 */
export function parseFactsHistory(raw) {
  if (raw == null) return { history: [], corrupt: false };
  try {
    const value = JSON.parse(raw);
    const valid = Array.isArray(value)
      && value.every((item) => item && typeof item === 'object' && typeof item.fact === 'string');
    return valid ? { history: value, corrupt: false } : { history: [], corrupt: true };
  } catch {
    return { history: [], corrupt: true };
  }
}

export function loadFactsHistory(storage = globalThis.localStorage) {
  try {
    const { history, corrupt } = parseFactsHistory(storage.getItem(FACTS_HISTORY_KEY));
    if (corrupt) storage.removeItem(FACTS_HISTORY_KEY);
    return history;
  } catch {
    return [];
  }
}
