// Headless player for balance testing. It plays through the real reducer and
// engine, so any change to the rules or the numbers shows up here.

import towerConfig from '../config/towerConfig.json';
import enemyConfig from '../config/enemyConfig.json';
import { gameReducer, createInitialState, PHASE } from '../engine/gameReducer.js';
import { createWaveState, step, isWaveCleared } from '../engine/step.js';
import { generateSingleWaveData } from '../utils/waveGenerator.js';
import { distToSegment, isOverlappingTower } from '../utils/pathUtils.js';
import { TOWER_SIZE, FINAL_WAVE } from '../config/gameConstants.js';

// Larger steps keep the simulation fast; the engine fires correctly at any step size.
const SIM_STEP_MS = 100;
const BUILD_ORDER = ['basic-picker', 'rapid-picker', 'sniper-picker', 'heavy-picker', 'frost-tower'];

function pathSamples(path, every = 10) {
  const samples = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    for (let d = 0; d < len; d += every) {
      samples.push({ x: a.x + ((b.x - a.x) * d) / len, y: a.y + ((b.y - a.y) * d) / len });
    }
  }
  return samples;
}

function distToPath(x, y, path) {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    best = Math.min(best, distToSegment(x, y, path[i - 1].x, path[i - 1].y, path[i].x, path[i].y));
  }
  return best;
}

/** Candidate tower centres, best coverage first, for each tower type. */
function rankSpots(map) {
  const samples = pathSamples(map.path);
  const spots = [];
  for (let x = 30; x <= map.board.width - 30; x += 20) {
    for (let y = 30; y <= map.board.height - 30; y += 20) {
      if (distToPath(x, y, map.path) >= map.pathWidth / 2 + 12) spots.push({ x, y });
    }
  }
  const ranked = {};
  for (const [type, cfg] of Object.entries(towerConfig)) {
    const range = cfg.levels[0].range;
    if (!range) continue;
    ranked[type] = spots
      .map((s) => ({ ...s, score: samples.filter((p) => Math.hypot(p.x - s.x, p.y - s.y) <= range).length }))
      .sort((a, b) => b.score - a.score);
  }
  return ranked;
}

function tryBuy(state, map, ranked, type) {
  const spot = ranked[type]?.find((s) => !state.towers.some((t) => isOverlappingTower(s.x, s.y, t.x, t.y, TOWER_SIZE)));
  if (!spot) return state;
  return gameReducer(state, { type: 'PLACE_TOWER', towerType: type, x: spot.x, y: spot.y, path: map.path, pathWidth: map.pathWidth });
}

function cheapestUpgrade(state) {
  let best = null;
  for (const t of state.towers) {
    const next = towerConfig[t.type].levels[t.level + 1];
    if (next && (!best || next.cost < best.cost)) best = { id: t.id, cost: next.cost };
  }
  return best;
}

/** Spend money like a sensible player: more towers early, upgrades once the board fills up. */
function build(state, map, ranked, maxActions = 100) {
  for (let guard = 0; guard < maxActions; guard++) {
    const type = BUILD_ORDER[state.towers.length % BUILD_ORDER.length];
    const buyCost = towerConfig[type].levels[0].cost;
    const upgrade = cheapestUpgrade(state);
    const wantMoreTowers = state.towers.length < 3 + state.wave;

    let next = state;
    if (wantMoreTowers && state.money >= buyCost) next = tryBuy(state, map, ranked, type);
    else if (upgrade && state.money >= upgrade.cost) next = gameReducer(state, { type: 'UPGRADE_TOWER', id: upgrade.id });
    else if (state.money >= buyCost) next = tryBuy(state, map, ranked, type);

    if (next.money === state.money) break;
    state = next;
  }
  return state;
}

/**
 * Plays one run. strategy: 'greedy' spends everything every wave,
 * 'casual' makes at most two purchases between waves, 'lazy' only spends the
 * starting money.
 */
export function playRun({ map, difficulty, strategy = 'greedy', maxWave = FINAL_WAVE }) {
  const ranked = rankSpots(map);
  let state = createInitialState();
  const healthByWave = [];

  while (state.phase === PHASE.BUILD && state.wave <= maxWave) {
    if (strategy === 'greedy' || state.wave === 1) state = build(state, map, ranked);
    else if (strategy === 'casual') state = build(state, map, ranked, 2);

    const waveData = generateSingleWaveData(difficulty, state.wave, map.id, map.waveStrength);
    state = gameReducer(state, { type: 'START_WAVE', waveReward: waveData.reward, quizEnabled: true });
    let engine = createWaveState(waveData, enemyConfig);

    for (let guard = 0; state.phase === PHASE.WAVE && guard < 100000; guard++) {
      const result = step(engine, SIM_STEP_MS, { path: map.path, towers: state.towers, towerConfig, enemyConfig });
      engine = result.state;
      state = gameReducer(state, { type: 'ENGINE_EVENTS', events: result.events, waveCleared: isWaveCleared(engine), random: 0 });
    }

    if (state.phase === PHASE.QUIZ) {
      // Assume the player gets every other question right.
      state = gameReducer(state, { type: 'QUIZ_ANSWERED', correct: state.wave % 2 === 0 });
    }
    healthByWave.push(state.health);
  }

  return {
    won: state.phase === PHASE.VICTORY,
    lastWave: state.phase === PHASE.GAME_OVER ? state.wave : state.wave - 1,
    healthByWave,
    towers: state.towers.length,
    unspent: state.money,
  };
}
