export const ECONOMY_BALANCE = Object.freeze({
  nukeCost: 650,
  nukeCooldownSeconds: 75,
  nukeDamage: 50,
  maxFarmTowers: 3,
  farmFullEfficiencyCount: 2,
  farmEfficiencyStep: 0.25,
  farmMinEfficiency: 0.25,
  quizBonusRate: 0.25,
  quizPenaltyRate: 0.5,
});

export function getFarmEfficiency(index, balance = ECONOMY_BALANCE) {
  if (index < balance.farmFullEfficiencyCount) {
    return 1;
  }

  const reduced = 1 - (index - (balance.farmFullEfficiencyCount - 1)) * balance.farmEfficiencyStep;
  return Math.max(balance.farmMinEfficiency, reduced);
}

export function calculateFarmIncome(towers = [], towerConfig, balance = ECONOMY_BALANCE) {
  const farmTowers = towers.filter((tower) => tower.type === 'farm-tower').slice(0, balance.maxFarmTowers);

  const breakdown = farmTowers.map((tower, index) => {
    const config = towerConfig?.[tower.type];
    if (!config) {
      return { towerId: tower.id, towerType: tower.type, level: tower.level || 0, baseIncome: 0, efficiency: 1, income: 0 };
    }

    const level = Math.min(tower.level || 0, config.levels.length - 1);
    const baseIncome = config.levels[level]?.incomePerWave || 0;
    const efficiency = getFarmEfficiency(index, balance);
    const income = Math.floor(baseIncome * efficiency);

    return {
      towerId: tower.id,
      towerType: tower.type,
      level,
      baseIncome,
      efficiency,
      income,
    };
  });

  const total = breakdown.reduce((sum, item) => sum + item.income, 0);
  return { total, breakdown, count: breakdown.length };
}
