/* 美食厨房独立本机记录：损坏数据、隐私模式与存储禁用均安全回退。 */
import { FOOD_STORAGE_KEY, RECIPE_MAP } from './data.js';

const DEFAULT_RECORD = Object.freeze({ version: 1, bestScore: 0, plays: 0, discovered: [] });
let memoryRecord = { ...DEFAULT_RECORD, discovered: [] };

function cleanNumber(value) {
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

export function sanitizeFoodRecord(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    version: 1,
    bestScore: cleanNumber(source.bestScore),
    plays: cleanNumber(source.plays),
    discovered: Array.isArray(source.discovered)
      ? [...new Set(source.discovered.filter(id => typeof id === 'string' && RECIPE_MAP[id]))]
      : [],
  };
}

function browserStorage() {
  try { return globalThis.localStorage; } catch (error) { return null; }
}

export function loadFoodRecord(storage) {
  const target = storage === undefined ? browserStorage() : storage;
  if (!target) return { ...memoryRecord, discovered: memoryRecord.discovered.slice() };
  try {
    const raw = target.getItem(FOOD_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RECORD, discovered: [] };
    return sanitizeFoodRecord(JSON.parse(raw));
  } catch (error) {
    return { ...memoryRecord, discovered: memoryRecord.discovered.slice() };
  }
}

export function saveFoodRecord(record, storage) {
  const clean = sanitizeFoodRecord(record);
  memoryRecord = { ...clean, discovered: clean.discovered.slice() };
  const target = storage === undefined ? browserStorage() : storage;
  if (!target) return false;
  try {
    target.setItem(FOOD_STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch (error) {
    return false;
  }
}

export function discoverFoodRecipe(id, storage) {
  const record = loadFoodRecord(storage);
  const isNew = Boolean(RECIPE_MAP[id]) && !record.discovered.includes(id);
  if (!isNew) return { isNew: false, saved: true, record };
  record.discovered.push(id);
  const saved = saveFoodRecord(record, storage);
  return { isNew: true, saved, record };
}

export function completeFoodRound(score, storage) {
  const record = loadFoodRecord(storage);
  record.plays += 1;
  record.bestScore = Math.max(record.bestScore, cleanNumber(score));
  const saved = saveFoodRecord(record, storage);
  return { saved, record };
}
