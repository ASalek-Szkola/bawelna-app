import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { loadSettings, saveSettings } from '../utils/storage';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribeSystemTheme(callback) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia(DARK_QUERY);
  mq.addEventListener?.('change', callback);
  return () => mq.removeEventListener?.('change', callback);
}

function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

/**
 * Settings that survive a reload. A manual theme choice wins over the system
 * setting until the player switches back to "system".
 */
export default function useSettings() {
  const [settings, setSettings] = useState(() => loadSettings());
  const systemTheme = useSyncExternalStore(subscribeSystemTheme, getSystemTheme, () => 'light');

  useEffect(() => { saveSettings(settings); }, [settings]);

  const updateSettings = useCallback((patch) => setSettings((prev) => ({ ...prev, ...patch })), []);

  return {
    settings,
    updateSettings,
    theme: settings.theme ?? systemTheme,
    themeFollowsSystem: settings.theme === null,
  };
}
