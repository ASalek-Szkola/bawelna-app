// Pure, React-free wave simulation.
//
// step(state, dtMs, { path, towers, towerConfig, enemyConfig }) -> { state, events }
//
// `state` is never mutated; a working copy is made at the start of each step.
// Speeds in enemyConfig are pixels per 100 ms.

import { buildPath, positionAt } from './path.js';
import {
  TOWER_SIZE,
  SLOW_TIMER_DEFAULT_MS,
  getSpawnInterval,
} from '../config/gameConstants.js';

const SPEED_UNIT_MS = 100;
/** How long a kill stays in recentKills, in simulated ms. */
export const KILL_EFFECT_MS = 1500;

/** Build the engine state for a wave from generator output. */
export function createWaveState(waveData, enemyConfig) {
  const healthScale = waveData?.healthScale ?? 1;
  const spawnQueue = [];
  let nextId = 1;
  for (const { type, count } of waveData?.enemies ?? []) {
    const cfg = enemyConfig[type];
    if (!cfg) continue;
    const maxHealth = cfg.health * healthScale;
    for (let i = 0; i < count; i++) {
      spawnQueue.push({ id: nextId++, type, health: maxHealth, maxHealth });
    }
  }
  return {
    time: 0,
    enemies: [],
    spawnQueue,
    totalInWave: spawnQueue.length,
    spawnInterval: getSpawnInterval(spawnQueue.length),
    spawnTimer: 0,
    towerRuntime: {},
    lastShots: {},
    recentKills: [],
  };
}

export function isWaveCleared(state) {
  return !!state && state.spawnQueue.length === 0 && state.enemies.length === 0;
}

function emptyEvents() {
  return { killReward: 0, kills: {}, killCount: 0, escapeDamage: 0, escapes: 0, shots: [] };
}

function towerLevelData(tower, towerConfig) {
  const data = towerConfig[tower.type];
  if (!data) return null;
  return data.levels[Math.min(tower.level ?? 0, data.levels.length - 1)];
}

function findTarget(enemies, cx, cy, range, mode) {
  let best = null;
  const rangeSq = range * range;
  for (const e of enemies) {
    if (e.health <= 0) continue;
    const dx = e.x - cx;
    const dy = e.y - cy;
    if (dx * dx + dy * dy > rangeSq) continue;
    if (!best) {
      best = e;
    } else if (mode === 'strongest') {
      if (e.health > best.health || (e.health === best.health && e.progress > best.progress)) best = e;
    } else if (e.progress > best.progress) {
      best = e;
    }
  }
  return best;
}

function hit(enemy, levelData, modifiers, time) {
  enemy.health -= levelData.damage * (modifiers?.[enemy.type] ?? 1);
  enemy.hitAt = time;
  if (levelData.slowFactor) {
    const stillSlowed = enemy.slowTimer > 0;
    enemy.slowFactor = stillSlowed ? Math.max(enemy.slowFactor, levelData.slowFactor) : levelData.slowFactor;
    enemy.slowTimer = Math.max(enemy.slowTimer, SLOW_TIMER_DEFAULT_MS);
  }
}

function fire(enemies, target, levelData, modifiers, time) {
  const splash = levelData.splashRadius;
  if (!splash) {
    hit(target, levelData, modifiers, time);
    return;
  }
  const splashSq = splash * splash;
  const tx = target.x;
  const ty = target.y;
  for (const e of enemies) {
    if (e.health <= 0) continue;
    const dx = e.x - tx;
    const dy = e.y - ty;
    if (dx * dx + dy * dy <= splashSq) hit(e, levelData, modifiers, time);
  }
}

export function step(state, dtMs, { path, towers = [], towerConfig, enemyConfig }) {
  const events = emptyEvents();
  const geometry = buildPath(path);
  const time = state.time + dtMs;

  // Working copy: enemies are shallow-copied so the caller's snapshot stays intact.
  const enemies = state.enemies.map((e) => ({ ...e }));
  const spawnQueue = state.spawnQueue.slice();
  const towerRuntime = { ...state.towerRuntime };
  const lastShots = { ...state.lastShots };

  // 1. Spawn on a timer, so slowing towers near the entrance do not delay the wave.
  let spawnTimer = state.spawnTimer - dtMs;
  while (spawnTimer <= 0 && spawnQueue.length > 0) {
    const queued = spawnQueue.shift();
    const start = positionAt(geometry, 0);
    enemies.push({ ...queued, progress: 0, x: start.x, y: start.y, slowTimer: 0, slowFactor: 0 });
    spawnTimer += state.spawnInterval;
  }
  if (spawnQueue.length === 0) spawnTimer = Math.max(spawnTimer, 0);

  // 2. Move; enemies that reach the end escape.
  let alive = [];
  for (const e of enemies) {
    const cfg = enemyConfig[e.type] ?? {};
    const slowed = e.slowTimer > 0;
    const speedMul = slowed ? 1 - e.slowFactor : 1;
    e.slowTimer = Math.max(0, e.slowTimer - dtMs);
    e.progress += ((cfg.speed ?? 0) / SPEED_UNIT_MS) * dtMs * speedMul;
    if (e.progress >= geometry.length) {
      events.escapeDamage += cfg.damageOnEscape ?? 0;
      events.escapes += 1;
      continue;
    }
    const pos = positionAt(geometry, e.progress);
    e.x = pos.x;
    e.y = pos.y;
    alive.push(e);
  }

  // 3. Towers fire. Cooldown overshoot carries over, so the real fire rate
  //    matches the configured one regardless of step size.
  for (const tower of towers) {
    const levelData = towerLevelData(tower, towerConfig);
    if (!levelData || !levelData.damage || !levelData.range) continue;

    const cx = tower.x + TOWER_SIZE / 2;
    const cy = tower.y + TOWER_SIZE / 2;
    let cooldown = (towerRuntime[tower.id] ?? 0) - dtMs;

    while (cooldown < 0) {
      const target = findTarget(alive, cx, cy, levelData.range, tower.targetingMode);
      if (!target) {
        cooldown = 0;
        break;
      }
      fire(alive, target, levelData, towerConfig[tower.type].damageModifiers, time);
      cooldown += levelData.fireRate;
      lastShots[tower.id] = { time, x: target.x, y: target.y };
      events.shots.push(tower.id);
    }
    towerRuntime[tower.id] = cooldown;
  }

  // 4. Remove the dead and pay for each exactly once. Recent kills are kept
  //    briefly so the board can show where the coins came from.
  const recentKills = (state.recentKills ?? []).filter((k) => time - k.time < KILL_EFFECT_MS);
  const survivors = [];
  for (const e of alive) {
    if (e.health > 0) {
      survivors.push(e);
      continue;
    }
    const reward = enemyConfig[e.type]?.killReward ?? 0;
    events.killReward += reward;
    recentKills.push({ id: e.id, x: e.x, y: e.y, reward, time });
    events.kills[e.type] = (events.kills[e.type] ?? 0) + 1;
    events.killCount += 1;
  }
  alive = survivors;

  return {
    state: { ...state, time, enemies: alive, spawnQueue, spawnTimer, towerRuntime, lastShots, recentKills },
    events,
  };
}

/** Flat damage to every enemy already on the board; kills are paid by the next step. */
export function applyNuke(state, damage) {
  return {
    ...state,
    enemies: state.enemies.map((e) => ({ ...e, health: e.health - damage })),
  };
}
