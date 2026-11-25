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

// ---------- collection ----------

const isIdList = (v) => Array.isArray(v) && v.every((id) => typeof id === 'string');

/** Ids of every fact the player has seen, kept apart from the capped history. */
export function loadSeenFacts(storage) {
  const seen = new Set(load('seenFacts', isIdList, [], storage));
  // Facts seen before the collection existed are still in the history.
  for (const item of loadFactsHistory(storage)) if (typeof item.id === 'string') seen.add(item.id);
  return seen;
}

export function markFactSeen(id, storage) {
  if (typeof id !== 'string') return;
  const seen = loadSeenFacts(storage);
  if (seen.has(id)) return;
  seen.add(id);
  save('seenFacts', [...seen], storage);
}
