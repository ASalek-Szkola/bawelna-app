import { useEffect, useRef } from 'react';
import towerConfig from '../config/towerConfig.json';
import { PHASE } from '../engine/gameReducer';

export const SHOP_TYPES = Object.keys(towerConfig);

/** Keys listed for the player; the shop number keys follow SHOP_TYPES. */
export const HOTKEY_HELP = [
  [`1–${SHOP_TYPES.length}`, 'wybór wieżyczki'],
  ['Spacja', 'start fali'],
  ['P', 'pauza'],
  ['U', 'ulepsz zaznaczoną'],
  ['S', 'sprzedaj zaznaczoną'],
  ['Esc', 'anuluj'],
];

const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
const isButton = (el) => el && (el.tagName === 'BUTTON' || el.getAttribute?.('role') === 'button' || el.getAttribute?.('role') === 'switch');

/**
 * Keyboard shortcuts for the main game screen. They stay off while a dialog
 * (quiz, settings, end screen) is open, except Escape closing the settings.
 */
export default function useHotkeys(game, { settingsOpen, closeSettings }) {
  const latest = useRef({ game, settingsOpen, closeSettings });
  useEffect(() => {
    latest.current = { game, settingsOpen, closeSettings };
  });

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(document.activeElement)) return;
      const { game: g, settingsOpen: open, closeSettings: close } = latest.current;
      const { state, selectedTower, actions } = g;

      if (e.key === 'Escape') {
        if (open) close();
        else actions.cancelSelection();
        return;
      }
      if (open || (state.phase !== PHASE.BUILD && state.phase !== PHASE.WAVE)) return;

      const key = e.key.toLowerCase();
      const shopIndex = Number.parseInt(e.key, 10) - 1;
      if (shopIndex >= 0 && shopIndex < SHOP_TYPES.length) {
        const type = SHOP_TYPES[shopIndex];
        if (state.money >= towerConfig[type].levels[0].cost) actions.selectShopType(type);
      } else if (e.key === ' ') {
        // Space on a focused button should press that button, not start a wave.
        if (isButton(document.activeElement)) return;
        e.preventDefault();
        actions.startWave();
      } else if (key === 'p') {
        if (state.phase === PHASE.WAVE) actions.togglePause();
      } else if (key === 'u' && selectedTower) {
        const next = towerConfig[selectedTower.type]?.levels[selectedTower.level + 1];
        if (next && state.money >= next.cost) actions.upgradeTower(selectedTower.id);
      } else if (key === 's' && selectedTower) {
        actions.sellTower(selectedTower.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
