import { useReducer, useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { gameReducer, createInitialState, canCastNuke, PHASE } from '../engine/gameReducer';
import { createWaveState, step, applyNuke, isWaveCleared } from '../engine/step';
import { generateSingleWaveData } from '../utils/waveGenerator';
import { ECONOMY_BALANCE } from '../utils/economyUtils';
import { TICK_MS, MAX_STEPS_PER_FRAME } from '../config/gameConstants';
import towerConfig from '../config/towerConfig.json';
import enemyConfig from '../config/enemyConfig.json';

const EMPTY_SNAPSHOT = Object.freeze({ enemies: [], remaining: 0, total: 0, lastShotAt: {} });

function snapshotOf(engine) {
  if (!engine) return EMPTY_SNAPSHOT;
  return {
    enemies: engine.enemies,
    remaining: engine.enemies.length + engine.spawnQueue.length,
    total: engine.totalInWave,
    lastShotAt: engine.lastShotAt,
  };
}

/**
 * The whole game behind one hook: rules in a reducer, the wave simulation in a
 * ref driven by requestAnimationFrame with a fixed timestep.
 */
export default function useGame({ mapData, difficulty, quizEnabled, autoStart }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);
  const [snapshot, setSnapshot] = useState(EMPTY_SNAPSHOT);
  const [gameSpeed, setGameSpeed] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedTowerId, setSelectedTowerId] = useState(null);
  const [shopSelectedType, setShopSelectedType] = useState(null);

  const engineRef = useRef(null);
  const towersRef = useRef(state.towers);
  useEffect(() => { towersRef.current = state.towers; }, [state.towers]);

  const waveData = useMemo(
    () => generateSingleWaveData(difficulty, state.wave, mapData.id),
    [difficulty, state.wave, mapData.id],
  );
  const nextWaveData = useMemo(
    () => generateSingleWaveData(difficulty, state.wave + 1, mapData.id),
    [difficulty, state.wave, mapData.id],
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
        const waveCleared = isWaveCleared(result.state);
        dispatch({ type: 'ENGINE_EVENTS', events: result.events, dtMs: TICK_MS, waveCleared, random: Math.random() });
        accumulator -= TICK_MS;
        steps++;
        if (waveCleared) break;
      }
      if (steps >= MAX_STEPS_PER_FRAME) accumulator = Math.min(accumulator, TICK_MS);
      setSnapshot(snapshotOf(engineRef.current));
      frameId = requestAnimationFrame(frame);
    };

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [running, gameSpeed, mapData.path]);

  // The engine only exists during a wave.
  useEffect(() => {
    if (state.phase !== PHASE.WAVE) engineRef.current = null;
  }, [state.phase]);

  const startWave = useCallback(() => {
    if (state.phase !== PHASE.BUILD) return;
    engineRef.current = createWaveState(waveData, enemyConfig);
    setSnapshot(snapshotOf(engineRef.current));
    dispatch({ type: 'START_WAVE', waveReward: waveData.reward, quizEnabled });
  }, [state.phase, waveData, quizEnabled]);

  useEffect(() => {
    if (autoStart && state.phase === PHASE.BUILD) startWave();
  }, [autoStart, state.phase, state.wave, startWave]);

  const castNuke = useCallback(() => {
    if (!canCastNuke(state) || !engineRef.current) return;
    engineRef.current = applyNuke(engineRef.current, ECONOMY_BALANCE.nukeDamage);
    setSnapshot(snapshotOf(engineRef.current));
    dispatch({ type: 'CAST_NUKE' });
  }, [state]);

  const placeTower = useCallback((x, y) => {
    if (!shopSelectedType) {
      setSelectedTowerId(null);
      return;
    }
    dispatch({ type: 'PLACE_TOWER', towerType: shopSelectedType, x, y, path: mapData.path, pathWidth: mapData.pathWidth });
    setShopSelectedType(null);
  }, [shopSelectedType, mapData]);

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
  }), [state, waveData, nextWaveData, gameSpeed, isPaused, selectedTower, shopSelectedType, actions]);

  // The snapshot changes every frame, so it is kept apart from the rest.
  return { game, snapshot: state.phase === PHASE.WAVE ? snapshot : EMPTY_SNAPSHOT };
}
