import { describe, it, expect } from 'vitest';
import { gameReducer, createInitialState, PHASE, QUESTIONS, sellValue, canCastNuke } from '../engine/gameReducer';
import { STARTING_HEALTH, STARTING_MONEY, FINAL_WAVE } from '../config/gameConstants';
import { ECONOMY_BALANCE } from '../utils/economyUtils';
import towerConfig from '../config/towerConfig.json';

const noEvents = { killReward: 0, kills: {}, killCount: 0, escapeDamage: 0, escapes: 0, shots: [] };
const events = (overrides) => ({ ...noEvents, ...overrides });
const path = [{ x: 0, y: 0 }, { x: 1000, y: 0 }];

const reduce = (state, ...actions) => actions.reduce(gameReducer, state);
const inWave = (overrides = {}, quizEnabled = true) =>
  reduce({ ...createInitialState(), ...overrides }, { type: 'START_WAVE', waveReward: 100, quizEnabled });
const cleared = (extra = {}) => ({ type: 'ENGINE_EVENTS', events: noEvents, dtMs: 33, waveCleared: true, random: 0, ...extra });

describe('gameReducer phases', () => {
  it('starts in build and moves to wave on START_WAVE', () => {
    const state = inWave();
    expect(state.phase).toBe(PHASE.WAVE);
    expect(state.waveReward).toBe(100);
  });

  it('ignores START_WAVE outside the build phase', () => {
    const state = inWave();
    expect(gameReducer(state, { type: 'START_WAVE', waveReward: 999 })).toBe(state);
  });

  it('applies kill rewards and escape damage from engine events', () => {
    const state = gameReducer(inWave(), { type: 'ENGINE_EVENTS', events: events({ killReward: 6, killCount: 2, escapeDamage: 15 }), dtMs: 33 });
    expect(state.money).toBe(STARTING_MONEY + 6);
    expect(state.health).toBe(STARTING_HEALTH - 15);
    expect(state.summary.kills).toBe(2);
    expect(state.phase).toBe(PHASE.WAVE);
  });

  it('goes to quiz when a wave is cleared with the quiz on, without paying yet', () => {
    const state = gameReducer(inWave(), cleared());
    expect(state.phase).toBe(PHASE.QUIZ);
    expect(state.quizQuestion).not.toBeNull();
    expect(state.money).toBe(STARTING_MONEY);
    expect(state.wave).toBe(1);
  });

  it('pays the wave plus bonus on a correct quiz answer and returns to build', () => {
    const state = reduce(inWave(), cleared(), { type: 'QUIZ_ANSWERED', correct: true });
    expect(state.phase).toBe(PHASE.BUILD);
    expect(state.wave).toBe(2);
    expect(state.money).toBe(STARTING_MONEY + 100 + Math.floor(100 * ECONOMY_BALANCE.quizBonusRate));
    expect(state.usedQuestionIds).toHaveLength(1);
    expect(state.answers).toEqual([{ questionId: state.usedQuestionIds[0], correct: true }]);
    expect(state.lastSummary.waveReward).toBe(100);
  });

  it('pays half the wave reward on a wrong answer by default', () => {
    const state = reduce(inWave(), cleared(), { type: 'QUIZ_ANSWERED', correct: false });
    expect(state.money).toBe(STARTING_MONEY + 50);
    expect(state.wave).toBe(2);
    expect(state.lastSummary.waveReward).toBe(50);
  });

  it('pays the base reward on a wrong answer when the penalty is off', () => {
    const start = reduce(createInitialState(), { type: 'START_WAVE', waveReward: 100, quizEnabled: true, quizPenalty: false });
    const state = reduce(start, cleared(), { type: 'QUIZ_ANSWERED', correct: false });
    expect(state.money).toBe(STARTING_MONEY + 100);
  });

  it('still pays farm income on a wrong answer', () => {
    const farm = { id: 't1', type: 'farm-tower', level: 0, x: 500, y: 500, targetingMode: 'first' };
    const state = reduce(inWave({ towers: [farm] }), cleared(), { type: 'QUIZ_ANSWERED', correct: false });
    expect(state.money).toBe(STARTING_MONEY + 50 + towerConfig['farm-tower'].levels[0].incomePerWave);
  });

  it('pays immediately and returns to build when the quiz is off', () => {
    const state = gameReducer(inWave({}, false), cleared());
    expect(state.phase).toBe(PHASE.BUILD);
    expect(state.wave).toBe(2);
    expect(state.money).toBe(STARTING_MONEY + 100);
  });

  it('includes farm income in the wave payout', () => {
    const farm = { id: 't1', type: 'farm-tower', level: 0, x: 500, y: 500, targetingMode: 'first' };
    const state = gameReducer(inWave({ towers: [farm] }, false), cleared());
    expect(state.money).toBe(STARTING_MONEY + 100 + towerConfig['farm-tower'].levels[0].incomePerWave);
  });

  it('ends the game with no reward when health hits 0 on the same step the wave clears', () => {
    const state = gameReducer(inWave({ health: 10 }), cleared({ events: events({ escapeDamage: 10 }) }));
    expect(state.phase).toBe(PHASE.GAME_OVER);
    expect(state.health).toBe(0);
    expect(state.money).toBe(STARTING_MONEY);
    expect(state.wave).toBe(1);
    expect(state.quizQuestion).toBeNull();
  });

  it('ignores engine events once the game is over', () => {
    const over = gameReducer(inWave({ health: 1 }), { type: 'ENGINE_EVENTS', events: events({ escapeDamage: 5 }) });
    expect(gameReducer(over, cleared({ events: events({ killReward: 50 }) }))).toBe(over);
  });

  it('moves to victory after clearing the final wave, and endless continues', () => {
    const won = gameReducer(inWave({ wave: FINAL_WAVE }, false), cleared());
    expect(won.phase).toBe(PHASE.VICTORY);
    const endless = gameReducer(won, { type: 'CONTINUE_ENDLESS' });
    expect(endless.phase).toBe(PHASE.BUILD);
    expect(endless.endless).toBe(true);
    const later = gameReducer(inWave({ wave: FINAL_WAVE, endless: true }, false), cleared());
    expect(later.phase).toBe(PHASE.BUILD);
  });

  it('does not repeat questions until all have been used', () => {
    // Endless, so the run does not stop at the final wave when there are more questions than waves.
    let state = { ...createInitialState(), endless: true };
    const seen = new Set();
    for (let i = 0; i < QUESTIONS.length; i++) {
      state = reduce(state, { type: 'START_WAVE', waveReward: 1, quizEnabled: true }, cleared({ random: 0.5 }));
      seen.add(state.quizQuestion.id);
      state = gameReducer(state, { type: 'QUIZ_ANSWERED', correct: false });
    }
    expect(seen.size).toBe(QUESTIONS.length);
  });

  it('RESET returns to a fresh state', () => {
    const state = reduce(inWave(), cleared(), { type: 'RESET' });
    expect(state).toEqual(createInitialState());
  });

  it('prefers a question whose fact was shown recently', () => {
    const target = QUESTIONS[QUESTIONS.length - 1];
    const state = reduce(createInitialState(), { type: 'FACT_SHOWN', id: target.id }, { type: 'START_WAVE', waveReward: 1, quizEnabled: true }, cleared({ random: 0 }));
    expect(state.quizQuestion.id).toBe(target.id);
  });

  it('ignores unknown fact ids', () => {
    const state = createInitialState();
    expect(gameReducer(state, { type: 'FACT_SHOWN', id: 'nope' })).toBe(state);
  });
});

describe('gameReducer towers', () => {
  const place = (state, towerType = 'basic-picker', x = 500, y = 300) =>
    gameReducer(state, { type: 'PLACE_TOWER', towerType, x, y, path, pathWidth: 40 });

  it('places a tower and charges for it', () => {
    const state = place(createInitialState());
    expect(state.towers).toHaveLength(1);
    expect(state.money).toBe(STARTING_MONEY - towerConfig['basic-picker'].levels[0].cost);
    expect(state.summary.spent).toBe(towerConfig['basic-picker'].levels[0].cost);
  });

  it('rejects a purchase it cannot afford instead of clamping money', () => {
    const state = place({ ...createInitialState(), money: 10 });
    expect(state.towers).toHaveLength(0);
    expect(state.money).toBe(10);
    expect(state.notice.text).toMatch(/monet/);
  });

  it('rejects placement on the path and on another tower', () => {
    expect(place(createInitialState(), 'basic-picker', 500, 5).towers).toHaveLength(0);
    const one = place(createInitialState());
    expect(place(one, 'basic-picker', 505, 305).towers).toHaveLength(1);
  });

  it('enforces the farm limit', () => {
    let state = { ...createInitialState(), money: 100000 };
    for (let i = 0; i < ECONOMY_BALANCE.maxFarmTowers + 1; i++) state = place(state, 'farm-tower', 100 + i * 60, 300);
    expect(state.towers).toHaveLength(ECONOMY_BALANCE.maxFarmTowers);
  });

  it('upgrades only when affordable', () => {
    const placed = place(createInitialState());
    const id = placed.towers[0].id;
    const upgraded = gameReducer(placed, { type: 'UPGRADE_TOWER', id });
    expect(upgraded.towers[0].level).toBe(1);
    const broke = gameReducer({ ...placed, money: 0 }, { type: 'UPGRADE_TOWER', id });
    expect(broke.towers[0].level).toBe(0);
  });

  it('sells for half of everything paid', () => {
    const placed = reduce(place(createInitialState()), { type: 'UPGRADE_TOWER', id: 't1' });
    const refund = sellValue(placed.towers[0]);
    const sold = gameReducer(placed, { type: 'SELL_TOWER', id: 't1' });
    expect(sold.towers).toHaveLength(0);
    expect(sold.money).toBe(placed.money + refund);
    expect(refund).toBe(Math.floor((towerConfig['basic-picker'].levels[0].cost + towerConfig['basic-picker'].levels[1].cost) / 2));
  });
});

describe('gameReducer nuke', () => {
  const cooldownMs = ECONOMY_BALANCE.nukeCooldownSeconds * 1000;

  it('charges and starts the cooldown only during a wave', () => {
    const rich = { money: 5000 };
    expect(gameReducer({ ...createInitialState(), ...rich }, { type: 'CAST_NUKE', now: 0 }).money).toBe(5000);
    const cast = gameReducer(inWave(rich), { type: 'CAST_NUKE', now: 1000 });
    expect(cast.money).toBe(5000 - ECONOMY_BALANCE.nukeCost);
    expect(cast.nukeReadyAt).toBe(1000 + cooldownMs);
    expect(gameReducer(cast, { type: 'CAST_NUKE', now: 1000 + cooldownMs - 1 })).toBe(cast);
    expect(gameReducer(cast, { type: 'CAST_NUKE', now: 1000 + cooldownMs }).money).toBe(5000 - 2 * ECONOMY_BALANCE.nukeCost);
  });

  it('is refused without enough money', () => {
    const state = inWave({ money: ECONOMY_BALANCE.nukeCost - 1 });
    expect(canCastNuke(state, 0)).toBe(false);
    expect(gameReducer(state, { type: 'CAST_NUKE', now: 0 })).toBe(state);
  });
});

describe('gameReducer engine events', () => {
  it('returns the same state for a step with nothing to report', () => {
    const state = inWave();
    expect(gameReducer(state, { type: 'ENGINE_EVENTS', events: noEvents })).toBe(state);
  });
});
