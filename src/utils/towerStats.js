import enemyConfig from '../config/enemyConfig.json';

// What the player sees about a tower level. Values come straight from towerConfig.
const STATS = [
  { key: 'damage', label: 'Obrażenia', format: (v) => `${v}` },
  { key: 'range', label: 'Zasięg', format: (v) => `${v}` },
  { key: 'fireRate', label: 'Strzał co', format: (v) => `${(v / 1000).toFixed(1)} s`, lowerIsBetter: true },
  { key: 'splashRadius', label: 'Obszar rażenia', format: (v) => `${v}` },
  { key: 'slowFactor', label: 'Spowolnienie', format: (v) => `${Math.round(v * 100)}%` },
  { key: 'incomePerWave', label: 'Dochód na falę', format: (v) => `${v}` },
];

/** Rows of { label, current, next, improved } for the given level and the one after it. */
export function towerStatRows(levelData, nextLevelData = null) {
  const shoots = (levelData.damage ?? 0) > 0;
  return STATS
    .filter(({ key }) => levelData[key] != null && (shoots || !['damage', 'range', 'fireRate'].includes(key)))
    .filter(({ key }) => levelData[key] !== 0)
    .map(({ key, label, format, lowerIsBetter }) => {
      const cur = levelData[key];
      const nxt = nextLevelData?.[key];
      const improved = nxt != null && (lowerIsBetter ? nxt < cur : nxt > cur);
      return { key, label, current: format(cur), next: nxt != null && nxt !== cur ? format(nxt) : null, improved };
    });
}

/** e.g. ["×1.5 przeciw: Bela bawełny"] */
export function damageModifierLines(towerData) {
  return Object.entries(towerData.damageModifiers ?? {}).map(
    ([enemyType, mul]) => `×${mul} przeciw: ${enemyConfig[enemyType]?.name ?? enemyType}`,
  );
}
