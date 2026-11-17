import { describe, it, expect } from 'vitest';
import mapsConfig from '../config/mapsConfig.json';
import { playRun } from '../sim/balanceBot';

// Guards the difficulty curve. Run the full table with:
// BALANCE_REPORT=full npx vitest run src/tests/balanceReport.test.js --silent=false
describe('balance', () => {
  it('a player who keeps building wins every map on Easy and Normal', () => {
    for (const difficulty of ['Easy', 'Normal']) {
      for (const map of mapsConfig) {
        expect(playRun({ map, difficulty, strategy: 'greedy' }).won, `${difficulty} ${map.id}`).toBe(true);
      }
    }
  });

  it('Hard is winnable but not on autopilot', () => {
    const wins = mapsConfig.filter((map) => playRun({ map, difficulty: 'Hard', strategy: 'greedy' }).won).length;
    expect(wins).toBeGreaterThanOrEqual(4);
    expect(wins).toBeLessThanOrEqual(6);
  });

  it('a player who stops building after wave 1 loses before wave 10, even on Easy', () => {
    for (const map of mapsConfig) {
      const run = playRun({ map, difficulty: 'Easy', strategy: 'lazy' });
      expect(run.won, map.id).toBe(false);
      expect(run.lastWave, map.id).toBeLessThan(10);
    }
  });
}, 120000);
