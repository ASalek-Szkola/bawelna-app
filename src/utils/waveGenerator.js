import { MAX_ENEMIES_PER_WAVE } from '../config/gameConstants.js';
import enemyConfig from '../config/enemyConfig.json';

// Each enemy's share of the wave budget lives next to it in enemyConfig.
const ENEMY_POWER_VALUES = Object.fromEntries(
  Object.entries(enemyConfig).map(([type, cfg]) => [type, cfg.power]),
);

export const DIFFICULTY_SETTINGS = {
  "Easy": {
    baseWavePower: 65,
    waveScale: 0.8,
    rewardBase: 80,
    rewardPerWave: 25,
    rewardMultiplier: 1.0,
    enemyDistribution: {
      early: ["basic", "fast"],
      mid: ["basic", "fast", "swarm", "tank"],
      late: ["basic", "fast", "swarm", "tank", "boss"]
    },
    tankBossThreshold: 4,
    bossWaveFrequency: 6
  },
  "Normal": {
    baseWavePower: 90,
    waveScale: 0.8,
    rewardBase: 80,
    rewardPerWave: 22,
    rewardMultiplier: 1.0,
    enemyDistribution: {
      early: ["basic", "fast", "swarm"],
      mid: ["basic", "fast", "swarm", "tank"],
      late:["basic", "fast", "swarm", "tank", "boss"]
    },
    tankBossThreshold: 3,
    bossWaveFrequency: 4
  },
  "Hard": {
    baseWavePower: 130,
    waveScale: 0.8,
    rewardBase: 70,
    rewardPerWave: 20,
    rewardMultiplier: 1.0,
    enemyDistribution: {
      early: ["fast", "swarm", "tank"],
      mid:["fast", "swarm", "tank", "boss"],
      late: ["fast", "swarm", "tank", "boss"]
    },
    tankBossThreshold: 2,
    bossWaveFrequency: 3
  }
};

function hashSeed(input) {
  let hash = 0;
  const normalized = String(input || '');
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash << 5) - hash + normalized.charCodeAt(i);
    hash |= 0;
  }
  return hash >>> 0;
}

function createSeededRandom(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArray(array, random) {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

/**
 * @param seedScope usually the map id, so each map gets its own waves
 * @param mapStrength multiplier from the map config; longer paths give towers
 *   more time to shoot, so they need stronger waves to be equally hard
 */
export function generateSingleWaveData(difficulty, waveNumber, seedScope = '', mapStrength = 1) {
  let actualDifficulty = difficulty;
  let settings = DIFFICULTY_SETTINGS[actualDifficulty];
  if (!settings) {
    console.warn(`Nieznany poziom trudności: ${difficulty}. Używanie domyślnego: Easy.`);
    actualDifficulty = "Easy";
    settings = DIFFICULTY_SETTINGS["Easy"];
  }

  const random = createSeededRandom(hashSeed(`${actualDifficulty}|${waveNumber}|${seedScope}`));

  // Quadratic growth tracks the player's cumulative income, so late waves get
  // about 10% harder each time instead of 25-35%, and a losing run declines
  // over several waves rather than in one. Early waves ramp gently.
  let currentWavePower = mapStrength * settings.baseWavePower * (1 + settings.waveScale * (waveNumber - 1) ** 2);
  let waveEnemies =[];
  let currentPowerSpent = 0;

  let availableEnemyTypes;
  if (waveNumber <= 3) {
    availableEnemyTypes = settings.enemyDistribution.early;
  } else if (waveNumber <= 6) {
    availableEnemyTypes = settings.enemyDistribution.mid;
  } else {
    availableEnemyTypes = settings.enemyDistribution.late;
  }

  const isBossWave = (waveNumber >= settings.tankBossThreshold && (waveNumber - settings.tankBossThreshold + 1) % settings.bossWaveFrequency === 0);
  if (isBossWave && availableEnemyTypes.includes("boss")) {
    const bossType = "boss";
    const bossCount = 1 + (actualDifficulty === "Hard" ? Math.floor((waveNumber - settings.tankBossThreshold) / settings.bossWaveFrequency) : 0);
    waveEnemies.push({ type: bossType, count: bossCount });
    currentPowerSpent += ENEMY_POWER_VALUES[bossType] * bossCount;
    currentWavePower *= 1.1;
  }

  let enemyCount = waveEnemies.reduce((sum, group) => sum + group.count, 0);

  while (currentWavePower - currentPowerSpent > ENEMY_POWER_VALUES.swarm / 2 && enemyCount < MAX_ENEMIES_PER_WAVE) {
    const remainingPower = currentWavePower - currentPowerSpent;
    const possibleEnemyTypesForFilling = shuffleArray(availableEnemyTypes.filter(type => type !== "boss"), random);

    let addedEnemyInThisIteration = false;

    // POPRAWA: Używamy bezpośrednio przetasowanej tablicy (losowej), a nie sortowanej wg siły
    for (const enemyType of possibleEnemyTypesForFilling) {
      const enemyPower = ENEMY_POWER_VALUES[enemyType];
      if (enemyPower <= remainingPower) {
        let countToAdd = 1;
        if (enemyType === "swarm") {
          countToAdd = Math.max(1, Math.floor(random() * (remainingPower / enemyPower / 2) + 1));
          countToAdd = Math.min(countToAdd, 50);
          if (enemyPower * countToAdd > remainingPower) {
              countToAdd = Math.max(1, Math.floor(remainingPower / enemyPower));
          }
        } else {
            countToAdd = Math.max(1, Math.floor(random() * (remainingPower / enemyPower / 3) + 1));
            if (enemyPower * countToAdd > remainingPower) {
                 countToAdd = Math.max(1, Math.floor(remainingPower / enemyPower));
            }
        }

        countToAdd = Math.min(countToAdd, MAX_ENEMIES_PER_WAVE - enemyCount);
        if (countToAdd <= 0) continue;

        let existingEnemyGroup = waveEnemies.find(e => e.type === enemyType);
        if (existingEnemyGroup) {
          existingEnemyGroup.count += countToAdd;
        } else {
          waveEnemies.push({ type: enemyType, count: countToAdd });
        }
        currentPowerSpent += enemyPower * countToAdd;
        enemyCount += countToAdd;
        addedEnemyInThisIteration = true;
        break;
      }
    }

    if (!addedEnemyInThisIteration) {
      break;
    }
  }

  if (waveEnemies.length === 0) {
    const weakest = [...availableEnemyTypes].sort((a,b) => ENEMY_POWER_VALUES[a] - ENEMY_POWER_VALUES[b])[0];
      if (weakest) {
          waveEnemies.push({type: weakest, count: 1});
          currentPowerSpent += ENEMY_POWER_VALUES[weakest];
      }
  }

  // Budget that did not fit under the enemy cap makes the enemies tougher instead.
  // Below the cap the leftover is just rounding, so it is ignored.
  const capped = enemyCount >= MAX_ENEMIES_PER_WAVE;
  const healthScale = capped ? Math.max(1, currentWavePower / Math.max(1, currentPowerSpent)) : 1;

  // Linear in the wave number, so money keeps its meaning in late waves.
  const reward = Math.round((settings.rewardBase + (waveNumber * settings.rewardPerWave)) * settings.rewardMultiplier);

  return {
    enemies: waveEnemies,
    reward: Math.max(50, reward),
    healthScale,
  };
}