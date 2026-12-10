import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CUISINES,
  INGREDIENTS,
  INGREDIENT_MAP,
  RECIPES,
  createRoundMenu,
  createOrderPlanner,
} from '../../src/food/kitchen/data.js';

assert.equal(RECIPES.length, 12, '总菜谱必须恰好 12 道');
assert.equal(new Set(RECIPES.map(recipe => recipe.id)).size, 12, '菜谱 id 必须唯一');
assert.equal(new Set(INGREDIENTS.map(item => item.id)).size, INGREDIENTS.length, '食材 id 必须唯一');

for (const cuisine of CUISINES) {
  assert.equal(RECIPES.filter(recipe => recipe.cuisine === cuisine.id).length, 4, `${cuisine.name}必须恰好 4 道`);
}
for (const recipe of RECIPES) {
  assert.ok(CUISINES.some(cuisine => cuisine.id === recipe.cuisine), `${recipe.id} 菜系无效`);
  assert.ok(recipe.name && recipe.short && recipe.culture && recipe.art, `${recipe.id} 文案或素材映射不全`);
  assert.ok(recipe.ingredients.length >= 4, `${recipe.id} 食材过少`);
  assert.equal(new Set(recipe.ingredients).size, recipe.ingredients.length, `${recipe.id} 食材重复`);
  recipe.ingredients.forEach(id => assert.ok(INGREDIENT_MAP[id], `${recipe.id} 引用了未知食材 ${id}`));
  assert.equal(new Set(recipe.steps.map(step => step.id)).size, recipe.steps.length, `${recipe.id} 步骤 id 重复`);
  assert.equal(recipe.steps.at(-1).type, 'plate', `${recipe.id} 最后一步必须装盘`);
  assert.ok(recipe.cookCount >= 1 && recipe.cookCount <= 3, `${recipe.id} 烹饪段数必须为 1–3`);
  for (const step of recipe.steps) {
    assert.ok(step.label, `${recipe.id} 存在无名称步骤`);
    if (step.type === 'cook') {
      assert.ok(step.seconds > 0 && step.seconds <= 5, `${recipe.id}/${step.id} 烹饪时间不合理`);
      assert.ok(step.grace >= 1 && step.grace <= 5, `${recipe.id}/${step.id} 宽限时间不合理`);
      assert.ok(step.method, `${recipe.id}/${step.id} 缺少烹饪方式`);
    }
  }
}

let seed = 20261125;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
for (let round = 0; round < 200; round += 1) {
  const menu = createRoundMenu(random);
  assert.equal(menu.length, 6, '每局菜单必须恰好 6 道');
  assert.equal(new Set(menu.map(recipe => recipe.id)).size, 6, '每局菜谱不能重复');
  for (const cuisine of CUISINES) assert.equal(menu.filter(recipe => recipe.cuisine === cuisine.id).length, 2, '每局每菜系必须 2 道');
  assert.ok(!(menu.some(recipe => recipe.id === 'stuffed-tofu') && menu.some(recipe => recipe.id === 'stuffed-bitter-melon')), '双酿不能同局');

  const next = createOrderPlanner(menu, random);
  const orders = Array.from({ length: 60 }, () => next());
  orders.forEach(recipe => assert.ok(menu.includes(recipe), '订单不能超出本局菜单'));
  assert.equal(new Set(orders.slice(0, 6).map(recipe => recipe.id)).size, 6, '前六单必须覆盖本局菜单');
  for (let i = 0; i < orders.length; i += 1) {
    if (i) {
      assert.notEqual(orders[i].cuisine, orders[i - 1].cuisine, '不能连续出现同一菜系');
      assert.notEqual(orders[i].id, orders[i - 1].id, '不能连续出现同一道菜');
    }
    if (i % 3 === 0) assert.equal(new Set(orders.slice(i, i + 3).map(recipe => recipe.cuisine)).size, 3, '每三单覆盖三个菜系');
  }
}

const dishSprite = readFileSync(new URL('../../public/assets/food/dishes.svg', import.meta.url), 'utf8');
const ingredientSprite = readFileSync(new URL('../../public/assets/food/ingredients.svg', import.meta.url), 'utf8');
const customerSprite = readFileSync(new URL('../../public/assets/food/customers.svg', import.meta.url), 'utf8');
for (const recipe of RECIPES) assert.ok(dishSprite.includes(`id="${recipe.id}"`), `成品素材缺少 ${recipe.id}`);
for (const group of new Set(INGREDIENTS.map(item => item.group))) assert.ok(ingredientSprite.includes(`id="${group}"`), `食材素材缺少 ${group}`);
for (const id of ['customer-1', 'customer-2', 'customer-3']) assert.ok(customerSprite.includes(`id="${id}"`), `顾客素材缺少 ${id}`);

console.log(`美食数据校验通过：${RECIPES.length} 道菜，${INGREDIENTS.length} 种共享食材，200 组菜单与连续订单均有效。`);
