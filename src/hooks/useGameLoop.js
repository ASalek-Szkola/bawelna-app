import { useState, useEffect, useRef, useCallback } from 'react';
import { createWaveState, step, applyNuke, isWaveCleared } from '../engine/step';
import { TICK_MS, MAX_STEPS_PER_FRAME } from '../config/gameConstants';
import towerConfig from '../config/towerConfig.json';
import enemyConfig from '../config/enemyConfig.json';

const EMPTY_SNAPSHOT = Object.freeze({ enemies: [], remaining: 0, total: 0, cleared: false, lastShotAt: {} });

function snapshotOf(engine) {
  if (!engine) return EMPTY_SNAPSHOT;
  return {
    enemies: engine.enemies,
    remaining: engine.enemies.length + engine.spawnQueue.length,
    total: engine.totalInWave,
    cleared: isWaveCleared(engine),
    lastShotAt: engine.lastShotAt,
  };
}

/**
 * Drives the pure engine with a fixed timestep. The engine state lives in a ref
 * and is the only authoritative copy; React gets one snapshot per frame.
 */
export default function useGameLoop({ towers = [], onEngineEvents, mapData, gameSpeed = 1, isPaused = false } = {}) {
  const engineRef = useRef(null);
  const towersRef = useRef(towers);
  const onEventsRef = useRef(onEngineEvents);
  const [snapshot, setSnapshot] = useState(EMPTY_SNAPSHOT);
  const [waveActive, setWaveActive] = useState(false);

  // Towers are only changed by the player, never by the loop, so syncing after render is safe.
  useEffect(() => { towersRef.current = towers; }, [towers]);
  useEffect(() => { onEventsRef.current = onEngineEvents; }, [onEngineEvents]);

  const startWave = useCallback((waveData) => {
    engineRef.current = createWaveState(waveData, enemyConfig);
    setSnapshot(snapshotOf(engineRef.current));
    setWaveActive(true);
  }, []);

  useEffect(() => {
    if (!waveActive || isPaused || !mapData?.path) return undefined;

    let frameId;
    let last = performance.now();
    let accumulator = 0;

    const frame = (now) => {
      // Clamp long gaps (tab in background) so we do not try to replay them.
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
        onEventsRef.current?.(result.events);
        accumulator -= TICK_MS;
        steps++;
      }
      if (steps >= MAX_STEPS_PER_FRAME) accumulator = Math.min(accumulator, TICK_MS);

      setSnapshot(snapshotOf(engineRef.current));
      frameId = requestAnimationFrame(frame);
    };

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [waveActive, isPaused, mapData, gameSpeed]);

  const clearEnemies = useCallback(() => {
    engineRef.current = null;
    setSnapshot(EMPTY_SNAPSHOT);
  }, []);

  const castNuke = useCallback((damage) => {
    if (!engineRef.current) return;
    engineRef.current = applyNuke(engineRef.current, damage);
    setSnapshot(snapshotOf(engineRef.current));
  }, []);

  return { snapshot, waveActive, setWaveActive, startWave, clearEnemies, castNuke };
}
