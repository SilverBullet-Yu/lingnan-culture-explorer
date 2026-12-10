/* 美食合成猜菜的本机记录口径：键名与 src/food/quiz/main.js 一致，主站只读、不改写。
   存储不可用或数据损坏时按空记录处理，不抛异常。 */
import { RECIPES } from '../data/recipes.js';

export const QUIZ_HIGH_KEY = 'lingnan-food-quiz-highscore';
export const QUIZ_UNLOCKED_KEY = 'lingnan-food-quiz-unlocked';

export function readQuizRecord() {
  let high = 0;
  let unlocked = 0;
  try {
    const rawHigh = parseInt(localStorage.getItem(QUIZ_HIGH_KEY) || '0', 10);
    high = Number.isFinite(rawHigh) && rawHigh > 0 ? rawHigh : 0;
    const rawUnlocked = JSON.parse(localStorage.getItem(QUIZ_UNLOCKED_KEY) || '[]');
    const ids = Array.isArray(rawUnlocked) ? rawUnlocked.filter(id => typeof id === 'string') : [];
    unlocked = new Set(ids).size;
  } catch (error) {
    high = 0;
    unlocked = 0;
  }
  return { high, unlocked, total: RECIPES.length, hasAny: high > 0 || unlocked > 0 };
}
