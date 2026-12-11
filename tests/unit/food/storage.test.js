import test from 'node:test';
import assert from 'node:assert/strict';
import { FOOD_STORAGE_KEY } from '../../../src/food/kitchen/data.js';
import { loadFoodRecord, saveFoodRecord, discoverFoodRecipe, completeFoodRound, sanitizeFoodRecord } from '../../../src/food/kitchen/storage.js';

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value)),
    data,
  };
}

test('本机记录过滤损坏字段、非法分数和未知菜谱', () => {
  const storage = fakeStorage({ [FOOD_STORAGE_KEY]: JSON.stringify({ bestScore: -9, plays: 'bad', discovered: ['white-cut-chicken', 'white-cut-chicken', 'not-real', 4] }) });
  assert.deepEqual(loadFoodRecord(storage), { version: 1, bestScore: 0, plays: 0, discovered: ['white-cut-chicken'] });
  assert.deepEqual(sanitizeFoodRecord(null), { version: 1, bestScore: 0, plays: 0, discovered: [] });
});

test('成功交付立即写入图鉴，重复发现不增加次数', () => {
  const storage = fakeStorage();
  const first = discoverFoodRecipe('oyster-omelette', storage);
  assert.equal(first.isNew, true);
  assert.equal(first.saved, true);
  const second = discoverFoodRecipe('oyster-omelette', storage);
  assert.equal(second.isNew, false);
  assert.deepEqual(loadFoodRecord(storage).discovered, ['oyster-omelette']);
});

test('结算更新最佳成绩与游玩次数，低分不覆盖最佳', () => {
  const storage = fakeStorage();
  completeFoodRound(520, storage);
  const result = completeFoodRound(300, storage);
  assert.equal(result.record.bestScore, 520);
  assert.equal(result.record.plays, 2);
  assert.deepEqual(loadFoodRecord(storage), result.record);
});

test('JSON 损坏和存储不可用均安全回退，内存中仍可继续记录', () => {
  const broken = fakeStorage({ [FOOD_STORAGE_KEY]: '{bad json' });
  assert.doesNotThrow(() => loadFoodRecord(broken));
  const unavailable = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); },
  };
  assert.doesNotThrow(() => discoverFoodRecipe('salt-baked-chicken', unavailable));
  const saved = saveFoodRecord({ bestScore: 88, plays: 1, discovered: ['salt-baked-chicken'] }, unavailable);
  assert.equal(saved, false);
  assert.equal(loadFoodRecord(unavailable).bestScore, 88);
  assert.equal(loadFoodRecord(null).bestScore, 88);
});
