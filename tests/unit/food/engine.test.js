import test from 'node:test';
import assert from 'node:assert/strict';
import { FoodEngine } from '../../../src/food/kitchen/engine.js';
import { RECIPES, RECIPE_MAP, CUISINES, createRoundMenu, createOrderPlanner } from '../../../src/food/kitchen/data.js';

function harness() {
  let time = 0;
  let seed = 42;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const engine = new FoodEngine({ now: () => time, random });
  return { engine, advance: ms => { time += ms; }, random };
}

function prepare(engine) {
  const order = engine.current;
  order.recipe.ingredients.forEach(id => engine.selectIngredient(id));
  assert.equal(order.stage, 'steps');
}

function finishCurrent(engine, advance) {
  prepare(engine);
  const order = engine.current;
  while (order.stage !== 'ready') {
    const step = order.recipe.steps[order.stepIndex];
    engine.act();
    if (step.type === 'cook') {
      advance(step.seconds * 1000);
      engine.act();
    }
  }
  return engine.deliver();
}

test('状态迁移：idle → running → paused → running → result', () => {
  const { engine, advance } = harness();
  assert.equal(engine.phase, 'idle');
  assert.equal(engine.menu.length, 6);
  engine.start();
  assert.equal(engine.phase, 'running');
  assert.equal(engine.orderCount, 1);
  advance(1000);
  engine.pause();
  const remaining = engine.remainingMs;
  advance(10000);
  engine.tick();
  assert.equal(engine.remainingMs, remaining);
  engine.resume();
  advance(500);
  engine.tick();
  assert.equal(engine.remainingMs, remaining - 500);
  engine.finish();
  assert.equal(engine.phase, 'result');
});

test('选材顺序不限，重复选择不扣耐心，干扰项扣 3 秒', () => {
  const { engine } = harness();
  engine.start({ menu: [RECIPE_MAP['white-cut-chicken']] });
  const order = engine.current;
  const reversed = order.recipe.ingredients.slice().reverse();
  engine.selectIngredient(reversed[0]);
  const patience = order.patienceMs;
  engine.selectIngredient(reversed[0]);
  assert.equal(order.patienceMs, patience);
  const decoy = order.options.find(id => !order.recipe.ingredients.includes(id));
  engine.selectIngredient(decoy);
  assert.equal(order.patienceMs, patience - 3000);
  assert.equal(engine.mistakes, 1);
  reversed.slice(1).forEach(id => engine.selectIngredient(id));
  assert.equal(order.stage, 'steps');
  assert.equal(order.selected.length, order.recipe.ingredients.length);
});

test('提前出锅只提示；超过成熟与宽限时间则烧焦并清空连击', () => {
  const { engine, advance } = harness();
  engine.start({ menu: [RECIPE_MAP['white-cut-chicken']] });
  prepare(engine);
  const order = engine.current;
  engine.act();
  advance(1000);
  const patience = order.patienceMs;
  engine.act();
  assert.match(engine.message.text, /还没熟/);
  assert.equal(order.patienceMs, patience - 1000);
  engine.combo = 3;
  advance(5000);
  engine.tick();
  assert.equal(engine.failed, 1);
  assert.equal(engine.combo, 0);
  assert.equal(engine.orderCount, 2);
  assert.match(engine.orderHistory[0].outcome, /burn/);
});

test('烹饪和顾客耐心在暂停时同时冻结，恢复后继续', () => {
  const { engine, advance } = harness();
  engine.start({ menu: [RECIPE_MAP['steamed-fish']] });
  prepare(engine);
  engine.act();
  engine.act();
  advance(1000);
  engine.pause();
  const cooking = engine.current.cooking.elapsedMs;
  const patience = engine.current.patienceMs;
  advance(20000);
  engine.tick();
  assert.equal(engine.current.cooking.elapsedMs, cooking);
  assert.equal(engine.current.patienceMs, patience);
  engine.resume();
  advance(1100);
  engine.act();
  assert.equal(engine.current.stepIndex, 2);
});

test('复杂菜获得耐心补偿，后续订单基础耐心逐步下降且不低于 24 秒', () => {
  const { engine } = harness();
  engine.start({ menu: [RECIPE_MAP['pork-with-mustard']] });
  assert.equal(engine.current.maxPatienceMs, 50000, '三段烹饪增加 10 秒');
  for (let i = 0; i < 12; i += 1) {
    engine.current.patienceMs = 0;
    engine.tick();
  }
  assert.equal(engine.current.maxPatienceMs, 34000, '第 13 单为最低 24 秒加三段烹饪 10 秒');
  const two = new FoodEngine({ now: () => 0, random: () => 0.5 });
  two.start({ menu: [RECIPE_MAP['stuffed-tofu']] });
  assert.equal(two.current.maxPatienceMs, 45000);
});

test('计分覆盖 1/2/3 段烹饪、速度奖励和 30 分连击上限', () => {
  for (const [id, base] of [['white-cut-chicken', 100], ['stuffed-tofu', 120], ['pork-with-mustard', 140]]) {
    const { engine, advance } = harness();
    engine.start({ menu: [RECIPE_MAP[id]] });
    const result = finishCurrent(engine, advance);
    assert.equal(result.base, base);
    assert.ok(result.speed >= 0 && result.speed <= 40);
  }
  const { engine, advance } = harness();
  engine.start({ menu: [RECIPE_MAP['shrimp-wonton']] });
  const bonuses = [];
  for (let i = 0; i < 6; i += 1) bonuses.push(finishCurrent(engine, advance).comboBonus);
  assert.deepEqual(bonuses, [0, 10, 20, 30, 30, 30]);
});

test('90 秒全局截止后不能继续交付，提前结算只保存一次结果', () => {
  let time = 0;
  let results = 0;
  const engine = new FoodEngine({ now: () => time, random: () => 0.5, onResult: () => { results += 1; } });
  engine.start({ menu: [RECIPE_MAP['white-cut-chicken']] });
  time = 90001;
  engine.tick();
  assert.equal(engine.phase, 'result');
  assert.equal(results, 1);
  assert.equal(engine.deliver().ok, false);
  engine.finish();
  assert.equal(results, 1);
});

test('连续订单每三单覆盖三菜系，前六单覆盖菜单，第七单后继续', () => {
  const { random } = harness();
  for (let round = 0; round < 20; round += 1) {
    const menu = createRoundMenu(random);
    const next = createOrderPlanner(menu, random);
    const orders = Array.from({ length: 18 }, () => next());
    assert.equal(new Set(orders.slice(0, 6).map(recipe => recipe.id)).size, 6);
    for (let i = 0; i < orders.length; i += 3) {
      assert.deepEqual(new Set(orders.slice(i, i + 3).map(recipe => recipe.cuisine)), new Set(CUISINES.map(cuisine => cuisine.id)));
    }
    assert.ok(menu.includes(orders[6]));
  }
});

test('12 道菜谱都能从选材到交付完整走通', () => {
  for (const recipe of RECIPES) {
    const { engine, advance } = harness();
    engine.start({ menu: [recipe] });
    const result = finishCurrent(engine, advance);
    assert.equal(result.ok, true, recipe.name);
    assert.equal(engine.delivered, 1, recipe.name);
    assert.ok(engine.discovered.has(recipe.id), recipe.name);
    assert.equal(engine.orderCount, 2, recipe.name);
  }
});
