import { load, save } from './storage';

// Older versions kept the history under its own key.
const LEGACY_KEY = 'quizFactsHistory';

/** An array of objects with a string `fact`; anything else is treated as corrupt. */
export function isValidFactsHistory(value) {
  return Array.isArray(value)
    && value.every((item) => item && typeof item === 'object' && typeof item.fact === 'string');
}

export function loadFactsHistory(storage) {
  try {
    (storage ?? globalThis.localStorage)?.removeItem(LEGACY_KEY);
  } catch {
    // storage blocked
  }
  return load('factsHistory', isValidFactsHistory, [], storage);
}

export function saveFactsHistory(history, storage) {
  save('factsHistory', history, storage);
}
