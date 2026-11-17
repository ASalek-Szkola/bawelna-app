// Prints the balance table: BALANCE_REPORT=1 npx vitest run src/tests/balanceReport.test.js --silent=false
import { it } from 'vitest';
import mapsConfig from '../config/mapsConfig.json';
import { playRun } from '../sim/balanceBot';

it.skipIf(!process.env.BALANCE_REPORT)('balance report', () => {
  for (const difficulty of ['Easy', 'Normal', 'Hard']) {
    for (const strategy of ['greedy', 'casual', 'lazy']) {
      const runs = mapsConfig.map((map) => ({ map: map.id, ...playRun({ map, difficulty, strategy }) }));
      const wins = runs.filter((r) => r.won).length;
      const waves = runs.map((r) => r.lastWave).join(',');
      const endHp = runs.map((r) => r.healthByWave.at(-1)).join(',');
      console.log(`${difficulty.padEnd(6)} ${strategy.padEnd(6)} wins ${wins}/6  last waves ${waves}  final hp ${endHp}`);
      if (process.env.BALANCE_REPORT === 'full') {
        for (const r of runs) console.log(`   ${r.map.padEnd(12)} hp ${r.healthByWave.join(',')}  unspent ${r.unspent}`);
      }
    }
  }
}, 600000);
