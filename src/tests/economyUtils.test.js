// \tests\economyUtils.test.js
import { describe, it, expect } from 'vitest';
import { getFarmEfficiency, calculateFarmIncome } from '../utils/economyUtils';
import realTowerConfig from '../config/towerConfig.json';

describe('economyUtils', () => {
  it('oblicza wydajność farmy zgodnie z mechaniką diminishing returns', () => {
    // Pierwsza i druga farma (indeksy 0, 1) pracują na 100%
    expect(getFarmEfficiency(0)).toBe(1);
    expect(getFarmEfficiency(1)).toBe(1);
    
    // Trzecia farma traci 25% wydajności (0.75)
    expect(getFarmEfficiency(2)).toBe(0.75);
    
    // Czwarta farma miałaby 50%, chociaż w grze nakładany jest sztuczny limit ilościowy
    expect(getFarmEfficiency(3)).toBe(0.5);
  });

  it('poprawnie oblicza dochód całkowity farm', () => {
    const mockTowers =[
      { id: 't1', type: 'farm-tower', level: 0 },
      { id: 't2', type: 'farm-tower', level: 1 },
      { id: 't3', type: 'farm-tower', level: 2 }
    ];
    
    const mockTowerConfig = {
      'farm-tower': {
        levels:[
          { incomePerWave: 30 },
          { incomePerWave: 65 },
          { incomePerWave: 125 }
        ]
      }
    };

    const result = calculateFarmIncome(mockTowers, mockTowerConfig);
    // t1: 30 * 1.0 = 30
    // t2: 65 * 1.0 = 65
    // t3: 125 * 0.75 = 93.75 -> zaokrąglenie w dół -> 93
    // Razem = 188
    expect(result.total).toBe(188);
    expect(result.count).toBe(3);
    expect(result.breakdown[2].efficiency).toBe(0.75);
    expect(result.breakdown[2].income).toBe(93);
  });
});

describe('farm balance', () => {
  const levels = realTowerConfig['farm-tower'].levels;

  it('pays back a level 1 farm in 6 to 8 waves', () => {
    const payback = levels[0].cost / levels[0].incomePerWave;
    expect(payback).toBeGreaterThanOrEqual(6);
    expect(payback).toBeLessThanOrEqual(8);
  });

  it('makes every upgrade pay back within 9 waves', () => {
    for (let i = 1; i < levels.length; i++) {
      const extraIncome = levels[i].incomePerWave - levels[i - 1].incomePerWave;
      expect(extraIncome).toBeGreaterThan(0);
      expect(levels[i].cost / extraIncome).toBeLessThanOrEqual(9);
    }
  });
});
