import { describe, it, expect } from 'vitest';
import {
  ROOT_KEY, STORAGE_VERSION, load, save, loadSettings, saveSettings, DEFAULT_SETTINGS,
  loadBestWaves, recordBestWave, loadTutorialDone, saveTutorialDone,
} from '../utils/storage';
import { loadFactsHistory, saveFactsHistory, loadSeenFacts, markFactSeen } from '../utils/factsHistory';

function memoryStorage(initial = {}) {
  const store = { ...initial };
  return {
    store,
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
  };
}

const withRoot = (root) => memoryStorage({ [ROOT_KEY]: JSON.stringify(root) });

describe('storage', () => {
  it('round-trips values under one versioned key', () => {
    const storage = memoryStorage();
    save('a', [1, 2], storage);
    save('b', { x: 1 }, storage);
    expect(Object.keys(storage.store)).toEqual([ROOT_KEY]);
    expect(load('a', Array.isArray, null, storage)).toEqual([1, 2]);
    expect(JSON.parse(storage.store[ROOT_KEY]).version).toBe(STORAGE_VERSION);
  });

  it.each(['null', '{}', '"x"', '[1,2]', 'not json', JSON.stringify({ version: 999, a: [1] })])(
    'falls back when the root value is %s',
    (raw) => {
      const storage = memoryStorage({ [ROOT_KEY]: raw });
      expect(load('a', Array.isArray, 'fallback', storage)).toBe('fallback');
    },
  );

  it('falls back when a value fails validation', () => {
    expect(load('a', Array.isArray, 'fallback', withRoot({ version: STORAGE_VERSION, a: 5 }))).toBe('fallback');
  });

  it('survives storage that throws', () => {
    const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    expect(load('a', () => true, 'fallback', broken)).toBe('fallback');
    expect(() => save('a', 1, broken)).not.toThrow();
  });
});

describe('settings', () => {
  it('uses defaults for missing or corrupt settings', () => {
    expect(loadSettings(memoryStorage())).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings(withRoot({ version: STORAGE_VERSION, settings: 'x' }))).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps valid fields and drops invalid ones', () => {
    const storage = withRoot({
      version: STORAGE_VERSION,
      settings: { difficulty: 'Hard', theme: 'purple', quizEnabled: false, autoStart: 'yes' },
    });
    expect(loadSettings(storage)).toEqual({ ...DEFAULT_SETTINGS, difficulty: 'Hard', quizEnabled: false });
  });

  it('round-trips', () => {
    const storage = memoryStorage();
    const settings = { ...DEFAULT_SETTINGS, mapId: 'map_loop', theme: 'dark', altGraphics: true };
    saveSettings(settings, storage);
    expect(loadSettings(storage)).toEqual(settings);
  });
});

describe('best waves', () => {
  it('only records improvements', () => {
    const storage = memoryStorage();
    recordBestWave('map_classic', 'Easy', 5, storage);
    recordBestWave('map_classic', 'Easy', 3, storage);
    recordBestWave('map_classic', 'Hard', 2, storage);
    expect(loadBestWaves(storage)).toEqual({ 'map_classic|Easy': 5, 'map_classic|Hard': 2 });
  });

  it('ignores a corrupt table', () => {
    expect(loadBestWaves(withRoot({ version: STORAGE_VERSION, bestWaves: { a: 'x' } }))).toEqual({});
  });
});

describe('facts history', () => {
  it.each([null, {}, 'x', [1, 2], [null], [{ fact: 3 }]])('rejects %j', (value) => {
    expect(loadFactsHistory(withRoot({ version: STORAGE_VERSION, factsHistory: value }))).toEqual([]);
  });

  it('round-trips a valid history and removes the old key', () => {
    const storage = memoryStorage({ quizFactsHistory: 'null' });
    const history = [{ id: '1', fact: 'Bawełna', shownAt: 1 }];
    saveFactsHistory(history, storage);
    expect(loadFactsHistory(storage)).toEqual(history);
    expect('quizFactsHistory' in storage.store).toBe(false);
  });
});

describe('tutorial flag', () => {
  it('defaults to not done, ignores junk and remembers completion', () => {
    expect(loadTutorialDone(memoryStorage())).toBe(false);
    expect(loadTutorialDone(withRoot({ version: STORAGE_VERSION, tutorialDone: 'yes' }))).toBe(false);
    const storage = memoryStorage();
    saveTutorialDone(true, storage);
    expect(loadTutorialDone(storage)).toBe(true);
  });
});

describe('seen facts', () => {
  it('includes facts from the old history and adds new ones once', () => {
    const storage = memoryStorage();
    saveFactsHistory([{ id: 'a', fact: 'A' }], storage);
    markFactSeen('b', storage);
    markFactSeen('b', storage);
    expect([...loadSeenFacts(storage)].sort()).toEqual(['a', 'b']);
    expect(JSON.parse(storage.store[ROOT_KEY]).seenFacts).toEqual(['a', 'b']);
  });
});
