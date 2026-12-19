/* 独立猜菜页和个人手记共用同一份记录口径。 */
import { RECIPES, RECIPE_MAP } from '../data/recipes.js';

export const QUIZ_HIGH_KEY = 'lingnan-food-quiz-highscore';
export const QUIZ_UNLOCKED_KEY = 'lingnan-food-quiz-unlocked';
export const QUIZ_PARTICIPATED_KEY = 'lingnan-food-quiz-participated';
export const QUIZ_SETTLEMENT_KEY = 'lingnan-food-quiz-settlement';

export function readQuizState() {
  let readError = false;
  function read(key, json = false) {
    try {
      const value = localStorage.getItem(key);
      return json ? JSON.parse(value) : value;
    } catch {
      readError = true;
      return null;
    }
  }
  const high = Number(read(QUIZ_HIGH_KEY));
  const highScore = Number.isSafeInteger(high) && high > 0 ? high : 0;
  const unlocked = new Set();
  const ids = read(QUIZ_UNLOCKED_KEY, true);
  if (Array.isArray(ids)) {
    for (const id of ids) {
      if (typeof id === 'string' && Object.hasOwn(RECIPE_MAP, id)) unlocked.add(id);
    }
  } else if (ids !== null) readError = true;

  const participated = read(QUIZ_PARTICIPATED_KEY) === '1' || highScore > 0 || unlocked.size > 0;
  const settlement = read(QUIZ_SETTLEMENT_KEY, true);
  const completed = !readError && Number.isSafeInteger(settlement?.correctCount)
    && settlement.correctCount > 0 && unlocked.has(settlement.recipeId);
  return { highScore, unlocked, participated, completed, readError };
}

export function readQuizRecord() {
  const { highScore: high, unlocked, participated, completed, readError } = readQuizState();
  return { high, unlocked: unlocked.size, total: RECIPES.length, hasAny: participated, participated, completed, readError };
}

// 存储被禁用时仍可继续玩；内存中的解锁不算已保存的证据。
function save(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch { return false; }
}

export function saveQuizParticipation() {
  return save(QUIZ_PARTICIPATED_KEY, '1');
}

export function saveQuizDish(recipeId) {
  const { unlocked, readError } = readQuizState();
  if (readError) return false;
  unlocked.add(recipeId);
  return save(QUIZ_UNLOCKED_KEY, JSON.stringify([...unlocked]));
}

export function saveQuizResult(score, recipeId, correctCount) {
  const { highScore, unlocked, completed, readError } = readQuizState();
  if (readError) return { saved: false, newRecord: false };
  const newRecord = score > highScore && save(QUIZ_HIGH_KEY, String(score));
  // 只在正常结算时写入首份合格证据，旧成绩和未完成局不能覆盖它。
  const settled = completed || correctCount === 0 || (unlocked.has(recipeId)
    && save(QUIZ_SETTLEMENT_KEY, JSON.stringify({ recipeId, correctCount })));
  return { saved: (score <= highScore || newRecord) && settled, newRecord };
}
