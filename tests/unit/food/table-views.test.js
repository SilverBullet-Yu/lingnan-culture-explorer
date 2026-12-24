import test from 'node:test';
import { RECIPES, RECIPE_MAP } from '../../../src/food/data/recipes.js';
import { opening, playing, result, gallery } from '../../../src/food/quiz/views.js';

const examples = [
  ['yuefu-xiajiao', '一笼虾饺', '隔着薄薄的饺皮，你能看见哪种颜色的馅？', '蒸笼里的粉红色', '透过半透明的饺皮，可以看见粉红的虾仁。'],
  ['chaoshan-guotiao', '一碗粿条', '看看碗里白色的粿条，它是圆的，还是宽扁的？', '米浆也能切成条', '把米浆蒸成薄片，再切成宽扁的粿条。'],
  ['hakka-niangdoufu', '一盘酿豆腐', '看金黄的豆腐块，肉馅藏在哪儿？', '豆腐也能包住馅', '豆腐中间挖个小窝，把肉馅填进去，这一步叫“酿”。'],
];
const dishes = examples.map(([id]) => RECIPE_MAP[id]);
const compactText = html => html.replace(/<[^>]*>/g, '').replace(/\s+/gu, '');
const includes = (t, text, expected) => t.assert.ok(text.includes(expected), '应展示「' + expected + '」');

for (const [id, heading, question] of examples) {
  test(RECIPE_MAP[id].region + '开场展示当地观察提问和开席入口', t => {
    const text = compactText(opening({ unlocked: new Set() }, '', RECIPE_MAP[id]));
    includes(t, text, heading);
    includes(t, text, question);
    includes(t, text, '开席·60秒');
  });
}

test('玩法说明使用实际按钮文案「合成这道菜」', t => {
  const html = opening({ unlocked: new Set() }, '');
  const help = html.match(/<dialog\b[^>]*>([\s\S]*?)<\/dialog>/u);
  t.assert.ok(help, '开场应包含玩法说明对话框');
  const text = compactText(help[1]);
  t.assert.match(text, /合成这道菜/u);
  t.assert.doesNotMatch(text, /合成提交/u);
});

const target = dishes[2];
const round = { target, hand: target.ingredients, selectedStove: null, score: 0, combo: 0, correctCount: 0, timeLeft: 51_000 };

test('局内根据空碟数提示还差几份食材', t => {
  for (const slots of [[target.ingredients[0], null, null], [target.ingredients[0], target.ingredients[1], null]]) {
    const remaining = slots.filter(item => item === null).length;
    includes(t, compactText(playing({ ...round, slots }, '51s')), '还差' + remaining + '份食材');
  }
});

test('局内展示备菜碟进度和合成动作', t => {
  const slots = [target.ingredients[0], null, null];
  const text = compactText(playing({ ...round, slots }, '51s'));
  includes(t, text, '备菜碟1/3');
  includes(t, text, '合成这道菜');
});

const settlement = { answered: [dishes[0], dishes[1], dishes[0]], score: 287, correctCount: 7, bestCombo: 4, highScore: 764, newRecord: false };

test('结算展示本局分数、次数和去重菜品数', t => {
  const html = result(settlement, '');
  const text = compactText(html);
  for (const expected of [settlement.score + '分', '最高连击×' + settlement.bestCombo,
    '累计答对' + settlement.correctCount + '次', '做出菜品2道', '历史最高' + settlement.highScore + '分', '今天上桌的菜共2道']) {
    includes(t, text, expected);
  }
  const names = [...html.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gu)].map(match => compactText(match[1]));
  t.assert.deepStrictEqual(names, dishes.slice(0, 2).map(dish => dish.name));
  t.assert.ok(!text.includes(target.name), '未答对的菜不应出现在结算菜单');
});

test('结算为本局上桌的三道示例菜展示对应做法', t => {
  const text = compactText(result({ ...settlement, answered: dishes }, ''));
  for (const [id, , , , method] of examples) includes(t, text, RECIPE_MAP[id].name + method);
});

const catalogue = { ...settlement, answered: [target], unlocked: new Set(dishes.map(dish => dish.id)), galleryFrom: 'result' };

test('图鉴只列已解锁菜，不展示未解锁占位，并动态计数', t => {
  for (const unlocked of [new Set(), catalogue.unlocked]) {
    const html = gallery({ ...catalogue, unlocked, answered: [] }, '');
    const text = compactText(html);
    t.assert.doesNotMatch(html, /未解锁/u, '不应显示未解锁占位或旧图例');
    includes(t, text, '已解锁' + unlocked.size + '/' + RECIPES.length + '道');
    includes(t, text, '还有' + (RECIPES.length - unlocked.size) + '道菜待发现');
    for (const dish of RECIPES) {
      if (unlocked.has(dish.id)) includes(t, text, dish.name);
      else t.assert.ok(!text.includes(dish.name), '图鉴不应列出未解锁菜：' + dish.name);
    }
  }
});

test('图鉴展示三道示例菜各自的线索', t => {
  const text = compactText(gallery(catalogue, ''));
  for (const [id, , , clue] of examples) includes(t, text, RECIPE_MAP[id].name + clue);
});

test('图鉴详情展示本局选料，食材来自真实食谱', t => {
  const text = compactText(gallery(catalogue, ''));
  includes(t, text, '本局选料' + target.ingredients.join(''));
});
