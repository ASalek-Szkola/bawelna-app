import { describe, it, expect } from 'vitest';
import quizConfig from '../config/quizConfig.json';
import towerConfig from '../config/towerConfig.json';
import enemyConfig from '../config/enemyConfig.json';
import mapsConfig from '../config/mapsConfig.json';
import { validateQuestions, validateTowers, validateEnemies, validateMaps } from '../config/validateConfig';
import { DIFFICULTY_SETTINGS } from '../utils/waveGenerator';
import { hasSprite } from '../utils/assetUtils';

describe('config integrity', () => {
  it('quiz questions are well formed', () => {
    expect(validateQuestions(quizConfig.questions)).toEqual([]);
  });

  it('catches a broken correctIndex, a duplicate option and a missing source', () => {
    const [first, second] = quizConfig.questions;
    const broken = [
      { ...first, correctIndex: first.options.length },
      { ...second, options: [second.options[0], second.options[0]], source: '' },
    ];
    const errors = validateQuestions(broken);
    expect(errors.some((e) => e.includes('correctIndex'))).toBe(true);
    expect(errors.some((e) => e.includes('not unique'))).toBe(true);
    expect(errors.some((e) => e.includes('missing source'))).toBe(true);
  });

  it('towers have every required field and a sprite', () => {
    expect(validateTowers(towerConfig, hasSprite)).toEqual([]);
  });

  it('enemies have every required field and a sprite', () => {
    expect(validateEnemies(enemyConfig, hasSprite)).toEqual([]);
  });

  it('maps have unique ids and paths inside the board', () => {
    expect(validateMaps(mapsConfig)).toEqual([]);
  });

  it('every enemy the wave generator can emit exists in enemyConfig', () => {
    for (const settings of Object.values(DIFFICULTY_SETTINGS)) {
      for (const types of Object.values(settings.enemyDistribution)) {
        for (const type of types) expect(enemyConfig, `enemy "${type}"`).toHaveProperty(type);
      }
    }
  });

  it('damage modifiers only name real enemies', () => {
    for (const tower of Object.values(towerConfig)) {
      for (const enemy of Object.keys(tower.damageModifiers ?? {})) expect(enemyConfig).toHaveProperty(enemy);
    }
  });
});
