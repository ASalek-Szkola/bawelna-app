// Everything the game keeps between visits lives under one versioned key.
// Reads are validated, so a corrupt or outdated value falls back to defaults
// instead of crashing the app.

export const ROOT_KEY = 'bawelnaPicker';
export const STORAGE_VERSION = 1;

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // access can throw when storage is disabled
  }
}

function readRoot(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(ROOT_KEY));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.version === STORAGE_VERSION) {
      return parsed;
    }
  } catch {
    // corrupt JSON: start over
  }
  return { version: STORAGE_VERSION };
}

export function load(key, validate, fallback, storage = defaultStorage()) {
  if (!storage) return fallback;
  const value = readRoot(storage)[key];
  return value !== undefined && validate(value) ? value : fallback;
}

export function save(key, value, storage = defaultStorage()) {
  if (!storage) return;
  try {
    const root = readRoot(storage);
    root[key] = value;
    storage.setItem(ROOT_KEY, JSON.stringify(root));
  } catch {
    // storage full or blocked: the game still works, it just forgets
  }
}

// ---------- settings ----------

export const DEFAULT_SETTINGS = Object.freeze({
  mapId: null,
  difficulty: 'Easy',
  theme: null, // null = follow the system setting
  altGraphics: false,
  quizEnabled: true,
  quizPenalty: true,
  autoStart: false,
  sound: true,
});

const SETTING_VALIDATORS = {
  mapId: (v) => v === null || typeof v === 'string',
  difficulty: (v) => ['Easy', 'Normal', 'Hard'].includes(v),
  theme: (v) => v === null || v === 'light' || v === 'dark',
  altGraphics: (v) => typeof v === 'boolean',
  quizEnabled: (v) => typeof v === 'boolean',
  quizPenalty: (v) => typeof v === 'boolean',
  autoStart: (v) => typeof v === 'boolean',
  sound: (v) => typeof v === 'boolean',
};

/** Field by field, so one bad value does not throw away the rest. */
export function sanitizeSettings(value) {
  const result = { ...DEFAULT_SETTINGS };
  if (!value || typeof value !== 'object') return result;
  for (const [key, isValid] of Object.entries(SETTING_VALIDATORS)) {
    if (key in value && isValid(value[key])) result[key] = value[key];
  }
  return result;
}

export function loadSettings(storage) {
  return sanitizeSettings(load('settings', () => true, null, storage));
}

export function saveSettings(settings, storage) {
  save('settings', sanitizeSettings(settings), storage);
}

// ---------- best results ----------

const isBestWaves = (v) => v && typeof v === 'object' && !Array.isArray(v)
  && Object.values(v).every((n) => Number.isInteger(n) && n > 0);

export const bestWaveKey = (mapId, difficulty) => `${mapId}|${difficulty}`;

export function loadBestWaves(storage) {
  return load('bestWaves', isBestWaves, {}, storage);
}

/** Records `wave` if it beats the stored best; returns the updated table. */
export function recordBestWave(mapId, difficulty, wave, storage) {
  const best = loadBestWaves(storage);
  const key = bestWaveKey(mapId, difficulty);
  if ((best[key] ?? 0) >= wave) return best;
  const next = { ...best, [key]: wave };
  save('bestWaves', next, storage);
  return next;
}

// ---------- tutorial ----------

export function loadTutorialDone(storage) {
  return load('tutorialDone', (v) => typeof v === 'boolean', false, storage);
}

export function saveTutorialDone(done, storage) {
  save('tutorialDone', done, storage);
}
