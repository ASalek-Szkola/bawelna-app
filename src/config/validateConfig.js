// Integrity rules for the JSON config. Each function returns a list of problems
// (empty when valid), so tests can show exactly what is wrong after an edit.

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isText = (v) => typeof v === 'string' && v.trim().length > 0;

export const QUESTION_TOPICS = ['history', 'cotton'];

export function validateQuestions(questions) {
  const errors = [];
  const ids = new Set();
  questions.forEach((q, i) => {
    const at = `question ${i} (${q.id ?? 'no id'})`;
    if (!isText(q.id)) errors.push(`${at}: missing id`);
    else if (ids.has(q.id)) errors.push(`${at}: duplicate id`);
    ids.add(q.id);
    if (!QUESTION_TOPICS.includes(q.topic)) errors.push(`${at}: topic must be one of ${QUESTION_TOPICS.join(', ')}`);
    if (!isText(q.source)) errors.push(`${at}: missing source`);
    if (!isText(q.question)) errors.push(`${at}: missing question text`);
    if (!isText(q.fact)) errors.push(`${at}: missing fact`);
    if (!Array.isArray(q.options) || q.options.length < 2) {
      errors.push(`${at}: needs at least two options`);
      return;
    }
    if (q.options.some((o) => !isText(o))) errors.push(`${at}: empty option`);
    if (new Set(q.options).size !== q.options.length) errors.push(`${at}: options are not unique`);
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
      errors.push(`${at}: correctIndex ${q.correctIndex} is out of range`);
    }
  });
  return errors;
}

export function validateTowers(towerConfig, spriteExists) {
  const errors = [];
  for (const [type, t] of Object.entries(towerConfig)) {
    if (!isText(t.name)) errors.push(`${type}: missing name`);
    if (!isText(t.description)) errors.push(`${type}: missing description`);
    if (!spriteExists(t.image)) errors.push(`${type}: image "${t.image}" not found in src/assets/sprites`);
    if (!Array.isArray(t.levels) || t.levels.length === 0) {
      errors.push(`${type}: no levels`);
      continue;
    }
    t.levels.forEach((lvl, i) => {
      for (const field of ['cost', 'range', 'damage', 'fireRate']) {
        if (!isNum(lvl[field]) || lvl[field] < 0) errors.push(`${type} level ${i}: ${field} must be a number >= 0`);
      }
      if (lvl.damage > 0 && !(lvl.fireRate > 0)) errors.push(`${type} level ${i}: a tower that shoots needs fireRate > 0`);
    });
    for (const [enemy, mul] of Object.entries(t.damageModifiers ?? {})) {
      if (!isNum(mul)) errors.push(`${type}: damage modifier for ${enemy} must be a number`);
    }
  }
  return errors;
}

export function validateEnemies(enemyConfig, spriteExists) {
  const errors = [];
  for (const [type, e] of Object.entries(enemyConfig)) {
    if (!isText(e.name)) errors.push(`${type}: missing name`);
    if (!spriteExists(e.image)) errors.push(`${type}: image "${e.image}" not found in src/assets/sprites`);
    for (const field of ['health', 'speed', 'damageOnEscape', 'killReward', 'power']) {
      if (!isNum(e[field]) || e[field] < 0) errors.push(`${type}: ${field} must be a number >= 0`);
    }
    if (!(e.health > 0)) errors.push(`${type}: health must be > 0`);
    if (!(e.power > 0)) errors.push(`${type}: power must be > 0`);
  }
  return errors;
}

export function validateMaps(maps) {
  const errors = [];
  const ids = new Set();
  maps.forEach((m, i) => {
    const at = `map ${i} (${m.id ?? 'no id'})`;
    if (!isText(m.id)) errors.push(`${at}: missing id`);
    else if (ids.has(m.id)) errors.push(`${at}: duplicate id`);
    ids.add(m.id);
    if (!isText(m.name)) errors.push(`${at}: missing name`);
    if (!isNum(m.board?.width) || !isNum(m.board?.height)) errors.push(`${at}: board size missing`);
    if (!isNum(m.pathWidth) || m.pathWidth <= 0) errors.push(`${at}: pathWidth must be > 0`);
    if (!Array.isArray(m.path) || m.path.length < 2) {
      errors.push(`${at}: path needs at least two points`);
      return;
    }
    m.path.forEach((p, j) => {
      if (!isNum(p.x) || !isNum(p.y) || p.x < 0 || p.y < 0 || p.x > m.board.width || p.y > m.board.height) {
        errors.push(`${at}: path point ${j} is outside the board`);
      }
    });
  });
  return errors;
}
