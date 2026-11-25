import { describe, it, expect } from 'vitest';
import { createWaveState, step, isWaveCleared, applyNuke, KILL_EFFECT_MS } from '../engine/step';
import { TOWER_SIZE, TICK_MS } from '../config/gameConstants';
import realTowerConfig from '../config/towerConfig.json';
import realEnemyConfig from '../config/enemyConfig.json';
import mapsConfig from '../config/mapsConfig.json';
import { generateSingleWaveData } from '../utils/waveGenerator';

const straightPath = [{ x: 0, y: 0 }, { x: 1000, y: 0 }];

const enemyConfig = {
  dummy: { health: 1e9, speed: 0, damageOnEscape: 7, killReward: 3 },
  walker: { health: 10, speed: 10, damageOnEscape: 7, killReward: 3 },
  slow: { health: 100, speed: 1, damageOnEscape: 1, killReward: 1 },
  fast: { health: 100, speed: 10, damageOnEscape: 1, killReward: 1 },
  fragile: { health: 1, speed: 0, damageOnEscape: 1, killReward: 4 },
};

const towerConfig = {
  gun: { levels: [{ damage: 1, range: 200, fireRate: 200 }] },
  big: { levels: [{ damage: 5, range: 200, fireRate: 1000 }] },
  splash: { levels: [{ damage: 2, range: 300, fireRate: 1000, splashRadius: 60 }] },
  frost: { levels: [{ damage: 0.1, range: 300, fireRate: 1000, slowFactor: 0.5 }] },
};

// Tower whose centre sits at (cx, cy).
const towerAt = (id, type, cx, cy, extra = {}) => ({
  id, type, level: 0, x: cx - TOWER_SIZE / 2, y: cy - TOWER_SIZE / 2, targetingMode: 'first', ...extra,
});

const enemyAt = (id, type, progress) => ({
  id, type, health: enemyConfig[type].health, maxHealth: enemyConfig[type].health,
  progress, x: progress, y: 0, slowTimer: 0, slowFactor: 0,
});

const stateWith = (enemies) => ({ ...createWaveState({ enemies: [] }, enemyConfig), enemies });

function run(state, totalMs, dtMs, ctx) {
  const totals = { escapeDamage: 0, killReward: 0, killCount: 0, shots: 0 };
  for (let t = 0; t < totalMs; t += dtMs) {
    const result = step(state, dtMs, ctx);
    state = result.state;
    totals.escapeDamage += result.events.escapeDamage;
    totals.killReward += result.events.killReward;
    totals.killCount += result.events.killCount;
    totals.shots += result.events.shots.length;
  }
  return { state, totals };
}

describe('engine step', () => {
  it('remembers where each tower shot and where kills happened, then forgets the kills', () => {
    const ctx = { path: straightPath, towers: [towerAt('t1', 'gun', 100, 0)], towerConfig, enemyConfig };
    const first = step(stateWith([enemyAt(1, 'fragile', 120)]), TICK_MS, ctx).state;
    expect(first.lastShots.t1).toMatchObject({ time: TICK_MS, x: 120, y: 0 });
    expect(first.recentKills).toEqual([{ id: 1, x: 120, y: 0, reward: 4, time: TICK_MS }]);

    const later = run(first, KILL_EFFECT_MS + TICK_MS, TICK_MS, ctx).state;
    expect(later.recentKills).toEqual([]);
  });

  it('walks an enemy along the whole path and charges escape damage exactly once', () => {
    const path = [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 50 }];
    const start = createWaveState({ enemies: [{ type: 'walker', count: 1 }] }, enemyConfig);
    const ctx = { path, towers: [], towerConfig, enemyConfig };

    // speed 10 = 0.1 px/ms, path length 100 -> escapes after 1000 ms
    const { state, totals } = run(start, 3000, TICK_MS, ctx);
    expect(totals.escapeDamage).toBe(7);
    expect(isWaveCleared(state)).toBe(true);
  });

  it('carries leftover movement across waypoints', () => {
    const path = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 100 }];
    const { state } = step(stateWith([enemyAt(1, 'fast', 5)]), 100, { path, towers: [], towerConfig, enemyConfig });
    // 10 px moved: 5 to the corner, 5 down the next segment
    expect(state.enemies[0].x).toBeCloseTo(10);
    expect(state.enemies[0].y).toBeCloseTo(5);
  });

  it.each([10, 20, 25, 50, 100, 200, 250, 500, 1000])(
    'fires a 200 ms tower exactly 5 times in 1000 ms with %i ms steps',
    (dt) => {
      const start = stateWith([enemyAt(1, 'dummy', 100)]);
      const ctx = { path: straightPath, towers: [towerAt('t', 'gun', 100, 20)], towerConfig, enemyConfig };
      const { totals } = run(start, 1000, dt, ctx);
      expect(totals.shots).toBe(5);
    },
  );

  it('"first" targets a fast enemy that has overtaken a slow one', () => {
    let state = stateWith([enemyAt(1, 'slow', 300), enemyAt(2, 'fast', 290)]);
    const ctx = { path: straightPath, towers: [], towerConfig, enemyConfig };
    state = run(state, 200, 50, ctx).state; // slow: 302, fast: 310
    const fastBefore = state.enemies.find((e) => e.id === 2);
    expect(fastBefore.progress).toBeGreaterThan(state.enemies.find((e) => e.id === 1).progress);

    const { state: after } = step(state, 10, { ...ctx, towers: [towerAt('t', 'gun', 305, 20)] });
    expect(after.enemies.find((e) => e.id === 2).health).toBe(99);
    expect(after.enemies.find((e) => e.id === 1).health).toBe(100);
  });

  it('"strongest" targets the enemy with the most health', () => {
    const weak = { ...enemyAt(1, 'slow', 310), health: 10 };
    const strong = enemyAt(2, 'slow', 300);
    const tower = towerAt('t', 'gun', 305, 20, { targetingMode: 'strongest' });
    const { state } = step(stateWith([weak, strong]), 10, { path: straightPath, towers: [tower], towerConfig, enemyConfig });
    expect(state.enemies.find((e) => e.id === 2).health).toBe(99);
  });

  it('splash damages everything within the radius of the target', () => {
    const enemies = [enemyAt(1, 'dummy', 300), enemyAt(2, 'dummy', 350), enemyAt(3, 'dummy', 400)];
    const { state } = step(stateWith(enemies), 10, {
      path: straightPath, towers: [towerAt('t', 'splash', 350, 0)], towerConfig, enemyConfig,
    });
    const hp = (id) => state.enemies.find((e) => e.id === id).health;
    // target is the furthest along (400); 350 is 50 away, 300 is 100 away
    expect(hp(3)).toBe(1e9 - 2);
    expect(hp(2)).toBe(1e9 - 2);
    expect(hp(1)).toBe(1e9);
  });

  it('slow halves movement while active', () => {
    const ctx = { path: straightPath, towerConfig, enemyConfig };
    let { state } = step(stateWith([enemyAt(1, 'fast', 100)]), 10, { ...ctx, towers: [towerAt('t', 'frost', 100, 20)] });
    const before = state.enemies[0].progress;
    state = step(state, 100, { ...ctx, towers: [] }).state;
    expect(state.enemies[0].progress - before).toBeCloseTo(5); // 10 px at full speed
  });

  it('pays the kill reward exactly once when several towers hit the same enemy', () => {
    const towers = [towerAt('a', 'big', 100, 20), towerAt('b', 'big', 100, -20)];
    const { totals, state } = run(stateWith([enemyAt(1, 'fragile', 100)]), 500, TICK_MS, {
      path: straightPath, towers, towerConfig, enemyConfig,
    });
    expect(totals.killCount).toBe(1);
    expect(totals.killReward).toBe(4);
    expect(state.enemies).toHaveLength(0);
  });

  it('nuke damages only enemies already on the board', () => {
    const state = { ...stateWith([enemyAt(1, 'slow', 100)]), spawnQueue: [{ id: 2, type: 'slow', health: 100, maxHealth: 100 }] };
    const nuked = applyNuke(state, 40);
    expect(nuked.enemies[0].health).toBe(60);
    expect(nuked.spawnQueue[0].health).toBe(100);
  });

  it('gives the same result whether steps are grouped 1 or 3 per frame', () => {
    const map = mapsConfig[0];
    const waveData = generateSingleWaveData('Normal', 8, map.id);
    const towers = [
      { id: 'a', type: 'basic-picker', level: 2, x: 230, y: 180, targetingMode: 'first' },
      { id: 'b', type: 'heavy-picker', level: 1, x: 430, y: 180, targetingMode: 'first' },
      { id: 'c', type: 'frost-tower', level: 0, x: 540, y: 380, targetingMode: 'first' },
    ];
    const ctx = { path: map.path, towers, towerConfig: realTowerConfig, enemyConfig: realEnemyConfig };

    const simulate = (stepsPerFrame) => {
      let state = createWaveState(waveData, realEnemyConfig);
      let kills = 0;
      for (let frame = 0; frame < 4000 && !isWaveCleared(state); frame++) {
        for (let i = 0; i < stepsPerFrame; i++) {
          const result = step(state, TICK_MS, ctx);
          state = result.state;
          kills += result.events.killCount;
        }
      }
      return kills;
    };

    const atSpeed1 = simulate(1);
    expect(atSpeed1).toBeGreaterThan(0);
    expect(simulate(3)).toBe(atSpeed1);
  });
});
