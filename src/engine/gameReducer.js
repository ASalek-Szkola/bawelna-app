// All game rules outside the wave simulation: phases, money, health, towers,
// wave completion and the quiz. Pure; randomness arrives in the action payload.

import towerConfig from '../config/towerConfig.json';
import quizConfig from '../config/quizConfig.json';
import { STARTING_HEALTH, STARTING_MONEY, FINAL_WAVE, TOWER_SIZE } from '../config/gameConstants.js';
import { ECONOMY_BALANCE, calculateFarmIncome } from '../utils/economyUtils.js';
import { isPointOnPath, isOverlappingTower } from '../utils/pathUtils.js';

export const PHASE = Object.freeze({
  BUILD: 'build',
  WAVE: 'wave',
  QUIZ: 'quiz',
  GAME_OVER: 'gameOver',
  VICTORY: 'victory',
});

export const QUESTIONS = quizConfig.questions ?? [];

const RECENT_FACTS = 10;

export function emptySummary() {
  return { kills: 0, killReward: 0, waveReward: 0, farm: 0, quizBonus: 0, spent: 0, refunded: 0 };
}

export function createInitialState() {
  return {
    phase: PHASE.BUILD,
    wave: 1,
    health: STARTING_HEALTH,
    money: STARTING_MONEY,
    towers: [],
    nextTowerId: 1,
    endless: false,
    quizEnabled: true,
    // A wrong answer costs half the wave reward; the player can turn this off in settings.
    quizPenalty: true,
    waveReward: 0,
    pendingReward: null,
    quizQuestion: null,
    usedQuestionIds: [],
    seenFactIds: [],
    answers: [],
    nukeReadyAt: 0,
    summary: emptySummary(),
    lastSummary: null,
    notice: null,
    noticeSeq: 0,
  };
}

// ---------- selectors ----------

export function levelData(tower) {
  const cfg = towerConfig[tower.type];
  return cfg?.levels[Math.min(tower.level, cfg.levels.length - 1)] ?? null;
}

export function sellValue(tower) {
  const cfg = towerConfig[tower.type];
  if (!cfg) return 0;
  const paid = cfg.levels.slice(0, tower.level + 1).reduce((sum, lvl) => sum + (lvl.cost || 0), 0);
  return Math.floor(paid / 2);
}

export function farmIncome(state) {
  return calculateFarmIncome(state.towers, towerConfig, ECONOMY_BALANCE).total;
}

/** `now` is the game clock: simulated milliseconds, which stop while paused or between waves. */
export function canCastNuke(state, now) {
  return state.phase === PHASE.WAVE && now >= state.nukeReadyAt && state.money >= ECONOMY_BALANCE.nukeCost;
}

export function quizBonusFor(baseReward) {
  return Math.floor(baseReward * ECONOMY_BALANCE.quizBonusRate);
}

/** What a wrong answer takes from the wave reward when the penalty is on. */
export function quizPenaltyFor(baseReward) {
  return Math.floor(baseReward * ECONOMY_BALANCE.quizPenaltyRate);
}

// ---------- helpers ----------

function notice(state, text) {
  const id = state.noticeSeq + 1;
  return { ...state, notice: { id, text }, noticeSeq: id };
}

function spend(state, amount) {
  return { ...state, money: state.money - amount, summary: { ...state.summary, spent: state.summary.spent + amount } };
}

function pickQuestion(state, random) {
  const unused = QUESTIONS.filter((q) => !state.usedQuestionIds.includes(q.id));
  const fresh = unused.length > 0 ? unused : QUESTIONS;
  // Prefer a question about a fact the ticker showed recently.
  const seen = fresh.filter((q) => state.seenFactIds.includes(q.id));
  const pool = seen.length > 0 ? seen : fresh;
  if (pool.length === 0) return null;
  const index = Math.min(pool.length - 1, Math.floor((random ?? 0) * pool.length));
  return pool[index];
}

function payWave(state, { base, farm, bonus }) {
  const summary = { ...state.summary, waveReward: base, farm, quizBonus: bonus };
  const clearedWave = state.wave;
  const won = clearedWave === FINAL_WAVE && !state.endless;
  return {
    ...state,
    money: state.money + base + farm + bonus,
    wave: clearedWave + 1,
    phase: won ? PHASE.VICTORY : PHASE.BUILD,
    pendingReward: null,
    quizQuestion: null,
    lastSummary: summary,
    summary: emptySummary(),
  };
}

/** The one place a cleared wave is paid out. */
function completeWave(state, random) {
  const base = state.waveReward;
  const farm = farmIncome(state);
  const question = state.quizEnabled ? pickQuestion(state, random) : null;
  if (!question) return payWave(state, { base, farm, bonus: 0 });
  return {
    ...state,
    phase: PHASE.QUIZ,
    pendingReward: { base, farm },
    quizQuestion: question,
  };
}

// ---------- reducer ----------

export function gameReducer(state, action) {
  switch (action.type) {
    case 'START_WAVE': {
      if (state.phase !== PHASE.BUILD) return state;
      return {
        ...state,
        phase: PHASE.WAVE,
        waveReward: action.waveReward ?? 0,
        quizEnabled: action.quizEnabled ?? state.quizEnabled,
        quizPenalty: action.quizPenalty ?? state.quizPenalty,
      };
    }

    case 'ENGINE_EVENTS': {
      if (state.phase !== PHASE.WAVE) return state;
      const { events, waveCleared = false, random } = action;
      // Most steps change nothing the UI shows; keep the same object so nothing re-renders.
      if (!waveCleared && !events.killReward && !events.killCount && !events.escapeDamage) return state;
      const health = Math.max(0, state.health - (events.escapeDamage ?? 0));
      let next = {
        ...state,
        health,
        money: state.money + (events.killReward ?? 0),
        summary: {
          ...state.summary,
          kills: state.summary.kills + (events.killCount ?? 0),
          killReward: state.summary.killReward + (events.killReward ?? 0),
        },
      };
      // Death takes priority over clearing the wave in the same step.
      if (health <= 0) return { ...next, phase: PHASE.GAME_OVER };
      if (waveCleared) next = completeWave(next, random);
      return next;
    }

    case 'QUIZ_ANSWERED': {
      if (state.phase !== PHASE.QUIZ || !state.pendingReward) return state;
      const { base, farm } = state.pendingReward;
      const question = state.quizQuestion;
      const withRecord = {
        ...state,
        usedQuestionIds: question ? [...state.usedQuestionIds, question.id] : state.usedQuestionIds,
        answers: question ? [...state.answers, { questionId: question.id, correct: !!action.correct }] : state.answers,
      };
      if (action.correct) return payWave(withRecord, { base, farm, bonus: quizBonusFor(base) });
      return payWave(withRecord, { base: state.quizPenalty ? base - quizPenaltyFor(base) : base, farm, bonus: 0 });
    }

    case 'PLACE_TOWER': {
      const { towerType, x, y, path = [], pathWidth = 0 } = action;
      if (state.phase !== PHASE.BUILD && state.phase !== PHASE.WAVE) return state;
      const cfg = towerConfig[towerType];
      if (!cfg) return state;
      if (isPointOnPath(x, y, path, pathWidth)) return notice(state, 'Nie można stawiać na ścieżce.');
      if (state.towers.some((t) => isOverlappingTower(x, y, t.x, t.y, TOWER_SIZE))) return state;
      if (towerType === 'farm-tower') {
        const farms = state.towers.filter((t) => t.type === 'farm-tower').length;
        if (farms >= ECONOMY_BALANCE.maxFarmTowers) {
          return notice(state, `Limit farm osiągnięty (${ECONOMY_BALANCE.maxFarmTowers}).`);
        }
      }
      const cost = cfg.levels[0].cost;
      if (state.money < cost) return notice(state, 'Brak monet!');
      const tower = {
        id: `t${state.nextTowerId}`,
        type: towerType,
        level: 0,
        x: Math.round(x - TOWER_SIZE / 2),
        y: Math.round(y - TOWER_SIZE / 2),
        targetingMode: 'first',
      };
      return { ...spend(state, cost), towers: [...state.towers, tower], nextTowerId: state.nextTowerId + 1 };
    }

    case 'UPGRADE_TOWER': {
      const tower = state.towers.find((t) => t.id === action.id);
      if (!tower) return state;
      const next = towerConfig[tower.type]?.levels[tower.level + 1];
      if (!next) return state;
      if (state.money < next.cost) return notice(state, 'Brak monet na ulepszenie.');
      return {
        ...spend(state, next.cost),
        towers: state.towers.map((t) => (t.id === action.id ? { ...t, level: t.level + 1 } : t)),
      };
    }

    case 'SELL_TOWER': {
      const tower = state.towers.find((t) => t.id === action.id);
      if (!tower) return state;
      const refund = sellValue(tower);
      return {
        ...state,
        money: state.money + refund,
        towers: state.towers.filter((t) => t.id !== action.id),
        summary: { ...state.summary, refunded: state.summary.refunded + refund },
      };
    }

    case 'SET_TARGETING':
      return {
        ...state,
        towers: state.towers.map((t) => (t.id === action.id ? { ...t, targetingMode: action.mode } : t)),
      };

    case 'CAST_NUKE': {
      if (!canCastNuke(state, action.now)) return state;
      return { ...spend(state, ECONOMY_BALANCE.nukeCost), nukeReadyAt: action.now + ECONOMY_BALANCE.nukeCooldownSeconds * 1000 };
    }

    case 'FACT_SHOWN': {
      if (!QUESTIONS.some((q) => q.id === action.id)) return state;
      const seenFactIds = [...state.seenFactIds.filter((id) => id !== action.id), action.id].slice(-RECENT_FACTS);
      return { ...state, seenFactIds };
    }

    case 'CONTINUE_ENDLESS':
      if (state.phase !== PHASE.VICTORY) return state;
      return { ...state, phase: PHASE.BUILD, endless: true };

    case 'RESET':
      // The facts the player has read stay relevant for the next run.
      return { ...createInitialState(), seenFactIds: state.seenFactIds };

    default:
      return state;
  }
}
