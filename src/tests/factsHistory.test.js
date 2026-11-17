import { describe, it, expect } from 'vitest';
import { parseFactsHistory, loadFactsHistory, FACTS_HISTORY_KEY } from '../utils/factsHistory';

describe('parseFactsHistory', () => {
  it.each(['null', '{}', '"x"', '[1,2]', '[null]', '[{"fact":3}]', 'not json'])(
    'rejects %s',
    (raw) => {
      expect(parseFactsHistory(raw)).toEqual({ history: [], corrupt: true });
    },
  );

  it('accepts a valid history', () => {
    const history = [{ id: 1, fact: 'Bawełna', shownAt: 1 }];
    expect(parseFactsHistory(JSON.stringify(history))).toEqual({ history, corrupt: false });
  });

  it('treats a missing key as empty, not corrupt', () => {
    expect(parseFactsHistory(null)).toEqual({ history: [], corrupt: false });
  });

  it('removes a corrupt stored value', () => {
    const store = { [FACTS_HISTORY_KEY]: 'null' };
    const storage = {
      getItem: (k) => store[k] ?? null,
      removeItem: (k) => { delete store[k]; },
    };
    expect(loadFactsHistory(storage)).toEqual([]);
    expect(FACTS_HISTORY_KEY in store).toBe(false);
  });
});
