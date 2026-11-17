// \config\gameConstants.js — Central game constants (no more magic numbers)

/** Tower sprite size in pixels */
export const TOWER_SIZE = 40;

/** Enemy sprite size in pixels */
export const ENEMY_SIZE = 32;

/** Player state at the start of a run */
export const STARTING_HEALTH = 100;
export const STARTING_MONEY = 500;

/** Hard cap on enemies in one wave; extra wave budget becomes enemy health instead. */
export const MAX_ENEMIES_PER_WAVE = 120;

/** Clearing this wave wins the game; the player may continue in endless mode. */
export const FINAL_WAVE = 20;

/** Fixed simulation step in milliseconds */
export const TICK_MS = 33;

/**
 * Time between spawns, by wave size. Larger waves arrive faster.
 * Evaluated top to bottom; first match wins.
 */
export const SPAWN_INTERVALS = [
  { minCount: 50, intervalMs: 300 },
  { minCount: 20, intervalMs: 500 },
  { minCount: 10, intervalMs: 700 },
  { minCount: 0, intervalMs: 1000 },
];

export function getSpawnInterval(totalInWave) {
  for (const { minCount, intervalMs } of SPAWN_INTERVALS) {
    if (totalInWave > minCount) return intervalMs;
  }
  return SPAWN_INTERVALS[SPAWN_INTERVALS.length - 1].intervalMs;
}

/** Most fixed steps the loop will run in one frame before dropping time (avoids a spiral after a stall). */
export const MAX_STEPS_PER_FRAME = 5;

/**
 * Damage modifiers: maps [towerType][enemyType] → multiplier.
 * Default is 1.0 (no modifier).
 */
export const DAMAGE_MODIFIERS = {
  'rapid-picker': { tank: 0.5 },
  'sniper-picker': { tank: 1.5 },
};

/**
 * Get the damage multiplier for a tower type attacking an enemy type.
 */
export function getDamageMultiplier(towerType, enemyType) {
  return DAMAGE_MODIFIERS[towerType]?.[enemyType] ?? 1;
}

/** Default slow timer duration when a tower with slowFactor hits */
export const SLOW_TIMER_DEFAULT_MS = 1500;
