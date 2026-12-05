import { useReducer, useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { gameReducer, createInitialState, canCastNuke, PHASE } from '../engine/gameReducer';
import { createWaveState, step, applyNuke, isWaveCleared } from '../engine/step';
import { createSnapshotStore } from '../engine/snapshotStore';
import { generateSingleWaveData } from '../utils/waveGenerator';
import { ECONOMY_BALANCE } from '../utils/economyUtils';
import { TICK_MS, MAX_STEPS_PER_FRAME, TOWER_SIZE } from '../config/gameConstants';
import { isPointOnPath, isOverlappingTower } from '../utils/pathUtils';
import towerConfig from '../config/towerConfig.json';
import enemyConfig from '../config/enemyConfig.json';

const EMPTY_SNAPSHOT = Object.freeze({ enemies: [], remaining: 0, total: 0, lastShots: {}, recentKills: [], time: 0, clock: 0 });

function snapshotOf(engine, clock) {
  if (!engine) return { ...EMPTY_SNAPSHOT, clock };
  return {
    clock,
    enemies: engine.enemies,
    remaining: engine.enemies.length + engine.spawnQueue.length,
    total: engine.totalInWave,
    lastShots: engine.lastShots,
    recentKills: engine.recentKills,
    time: engine.time,
  };
}

/**
 * The whole game behind one hook: rules in a reducer, the wave simulation in a
 * ref driven by requestAnimationFrame with a fixed timestep.
 */
export default function useGame({ mapData, difficulty, quizEnabled, quizPenalty, autoStart }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);
  const [snapshotStore] = useState(() => createSnapshotStore(EMPTY_SNAPSHOT));
  const [gameSpeed, setGameSpeed] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedTowerId, setSelectedTowerId] = useState(null);
  const [shopSelectedType, setShopSelectedType] = useState(null);

  const engineRef = useRef(null);
  // Simulated time across the whole run; drives cooldowns so they pause with the game.
  const clockRef = useRef(0);
  const towersRef = useRef(state.towers);
  useEffect(() => { towersRef.current = state.towers; }, [state.towers]);

  const waveData = useMemo(
    () => generateSingleWaveData(difficulty, state.wave, mapData.id, mapData.waveStrength),
    [difficulty, state.wave, mapData.id, mapData.waveStrength],
  );
  const nextWaveData = useMemo(
    () => generateSingleWaveData(difficulty, state.wave + 1, mapData.id, mapData.waveStrength),
    [difficulty, state.wave, mapData.id, mapData.waveStrength],
  );

  const running = state.phase === PHASE.WAVE && !isPaused;

  useEffect(() => {
    if (!running) return undefined;
    let frameId;
    let last = performance.now();
    let accumulator = 0;

    const frame = (now) => {
      accumulator += Math.min(now - last, 250) * gameSpeed;
      last = now;
      let steps = 0;
      while (accumulator >= TICK_MS && engineRef.current && steps < MAX_STEPS_PER_FRAME) {
        const result = step(engineRef.current, TICK_MS, {
          path: mapData.path,
          towers: towersRef.current,
          towerConfig,
          enemyConfig,
        });
        engineRef.current = result.state;
        clockRef.current += TICK_MS;
        const waveCleared = isWaveCleared(result.state);
        dispatch({ type: 'ENGINE_EVENTS', events: result.events, waveCleared, random: Math.random() });
        accumulator -= TICK_MS;
        steps++;
        if (waveCleared) break;
      }
      if (steps >= MAX_STEPS_PER_FRAME) accumulator = Math.min(accumulator, TICK_MS);
      snapshotStore.set(snapshotOf(engineRef.current, clockRef.current));
      frameId = requestAnimationFrame(frame);
    };

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [running, gameSpeed, mapData.path, snapshotStore]);

  // The engine only exists during a wave.
  useEffect(() => {
    if (state.phase === PHASE.WAVE) return;
    engineRef.current = null;
    snapshotStore.set(snapshotOf(null, clockRef.current));
  }, [state.phase, snapshotStore]);

  const startWave = useCallback(() => {
    if (state.phase !== PHASE.BUILD) return;
    engineRef.current = createWaveState(waveData, enemyConfig);
    snapshotStore.set(snapshotOf(engineRef.current, clockRef.current));
    dispatch({ type: 'START_WAVE', waveReward: waveData.reward, quizEnabled, quizPenalty });
  }, [state.phase, waveData, quizEnabled, quizPenalty, snapshotStore]);

  useEffect(() => {
    // Only chains waves: the first wave of a run (or after a restart) waits for the player to build.
    if (autoStart && state.phase === PHASE.BUILD && state.wave > 1) startWave();
  }, [autoStart, state.phase, state.wave, startWave]);

  const castNuke = useCallback(() => {
    if (!canCastNuke(state, clockRef.current) || !engineRef.current) return;
    engineRef.current = applyNuke(engineRef.current, ECONOMY_BALANCE.nukeDamage);
    snapshotStore.set(snapshotOf(engineRef.current, clockRef.current));
    dispatch({ type: 'CAST_NUKE', now: clockRef.current });
  }, [state, snapshotStore]);

  const placeTower = useCallback((x, y) => {
    if (!shopSelectedType) {
      setSelectedTowerId(null);
      return;
    }
    dispatch({ type: 'PLACE_TOWER', towerType: shopSelectedType, x, y, path: mapData.path, pathWidth: mapData.pathWidth });
    // A miss on the path or another tower keeps the tower in hand so the player can try again.
    const blocked = isPointOnPath(x, y, mapData.path, mapData.pathWidth)
      || state.towers.some((t) => isOverlappingTower(x, y, t.x, t.y, TOWER_SIZE));
    if (!blocked) setShopSelectedType(null);
  }, [shopSelectedType, mapData, state.towers]);

  const selectShopType = useCallback((type) => {
    setShopSelectedType(type);
    setSelectedTowerId(null);
  }, []);

  const selectTower = useCallback((id) => {
    setSelectedTowerId(id);
    setShopSelectedType(null);
  }, []);

  const cancelSelection = useCallback(() => {
    setShopSelectedType(null);
    setSelectedTowerId(null);
  }, []);

  const sellTower = useCallback((id) => {
    dispatch({ type: 'SELL_TOWER', id });
    setSelectedTowerId((prev) => (prev === id ? null : prev));
  }, []);

  const reset = useCallback(() => {
    dispatch({ type: 'RESET' });
    setGameSpeed(1);
    setIsPaused(false);
    setSelectedTowerId(null);
    setShopSelectedType(null);
  }, []);

  const actions = useMemo(() => ({
    startWave,
    castNuke,
    placeTower,
    selectShopType,
    selectTower,
    cancelSelection,
    sellTower,
    reset,
    setGameSpeed,
    togglePause: () => setIsPaused((p) => !p),
    resume: () => setIsPaused(false),
    upgradeTower: (id) => dispatch({ type: 'UPGRADE_TOWER', id }),
    setTargeting: (id, mode) => dispatch({ type: 'SET_TARGETING', id, mode }),
    answerQuiz: (correct) => dispatch({ type: 'QUIZ_ANSWERED', correct }),
    factShown: (id) => dispatch({ type: 'FACT_SHOWN', id }),
    continueEndless: () => dispatch({ type: 'CONTINUE_ENDLESS' }),
  }), [startWave, castNuke, placeTower, selectShopType, selectTower, cancelSelection, sellTower, reset]);

  const selectedTower = useMemo(
    () => state.towers.find((t) => t.id === selectedTowerId) ?? null,
    [state.towers, selectedTowerId],
  );

  const game = useMemo(() => ({
    state,
    waveData,
    nextWaveData,
    gameSpeed,
    isPaused,
    selectedTower,
    shopSelectedType,
    actions,
    snapshotStore,
  }), [state, waveData, nextWaveData, gameSpeed, isPaused, selectedTower, shopSelectedType, actions, snapshotStore]);

  return game;
}
