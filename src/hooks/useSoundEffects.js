import { useEffect, useRef } from 'react';
import { PHASE } from '../engine/gameReducer';
import { playSound, setSoundEnabled, unlockAudio } from '../utils/sound';

// Real milliseconds between repeats, so a full board does not turn into noise.
const SHOT_GAP_MS = 70;
const KILL_GAP_MS = 50;

/** Turns game changes into sound effects. Quiz answers play their own. */
export default function useSoundEffects(game, enabled) {
  const { state, snapshotStore } = game;

  useEffect(() => {
    setSoundEnabled(enabled);
    if (enabled) unlockAudio();
  }, [enabled]);

  // The audio context may only start after the player interacts with the page.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Shots and kills come from the per-frame snapshot.
  useEffect(() => {
    let lastShotTime = 0;
    let knownKills = new Set();
    let lastShotSound = 0;
    let lastKillSound = 0;
    return snapshotStore.subscribe(() => {
      const { lastShots, recentKills } = snapshotStore.get();
      const now = performance.now();

      let newest = 0;
      for (const shot of Object.values(lastShots ?? {})) newest = Math.max(newest, shot.time);
      if (newest < lastShotTime) lastShotTime = 0; // a new wave restarts engine time
      if (newest > lastShotTime && now - lastShotSound > SHOT_GAP_MS) {
        playSound('shot');
        lastShotSound = now;
      }
      lastShotTime = newest;

      const ids = new Set((recentKills ?? []).map((k) => k.id));
      const fresh = [...ids].some((id) => !knownKills.has(id));
      if (fresh && now - lastKillSound > KILL_GAP_MS) {
        playSound('kill');
        lastKillSound = now;
      }
      knownKills = ids;
    });
  }, [snapshotStore]);

  const prev = useRef({ phase: state.phase, health: state.health, towers: state.towers.length });
  useEffect(() => {
    const before = prev.current;
    if (state.phase !== before.phase) {
      if (state.phase === PHASE.WAVE) playSound('waveStart');
      else if (state.phase === PHASE.GAME_OVER) playSound('gameOver');
      else if (before.phase === PHASE.WAVE) playSound('waveClear');
    }
    if (state.health < before.health && state.phase !== PHASE.GAME_OVER) playSound('escape');
    if (state.towers.length > before.towers) playSound('place');
    prev.current = { phase: state.phase, health: state.health, towers: state.towers.length };
  }, [state.phase, state.health, state.towers.length]);
}
