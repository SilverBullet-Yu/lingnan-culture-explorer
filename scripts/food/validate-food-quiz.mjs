/* 校验菜谱数据契约：同灶台+同组合唯一、食材全部来自食材池、数量、难度分布、图片资源。 */
import fs from 'node:fs';
import path from 'node:path';
import {
  RECIPES, INGREDIENT_POOL, REGIONS, comboKey,
  displayNameOf, difficultyForCorrectCount, comboMultiplier,
} from '../../src/food/data/recipes.js';

const errors = [];
const poolSet = new Set(INGREDIENT_POOL);
const regionIds = new Set(REGIONS.map(r => r.id));
const seen = new Map(); // comboKey|region -> recipe name
const usedIngredients = new Set();
const diffCount = { 招牌: 0, 易混淆: 0, 冷门: 0 };

for (const r of RECIPES) {
  if (!r.id || !r.name || !r.region || !Array.isArray(r.ingredients) || r.ingredients.length < 2 || r.ingredients.length > 5) {
    errors.push(`菜谱结构不合法（食材需 2~5 种）：${JSON.stringify(r)}`);
    continue;
  }
  if (!regionIds.has(r.region)) errors.push(`${r.name}：未知灶台 ${r.region}`);
  if (!(r.difficulty in diffCount)) errors.push(`${r.name}：未知难度 ${r.difficulty}`); else diffCount[r.difficulty]++;
  if (!r.culture || r.culture.length > 40) errors.push(`${r.name}：科普文案为空或过长(>40字)`);
  for (const ing of r.ingredients) {
    if (!poolSet.has(ing)) errors.push(`${r.name}：食材「${ing}」不在食材池`);
    usedIngredients.add(ing);
  }
  if (new Set(r.ingredients).size !== r.ingredients.length) errors.push(`${r.name}：食材不能重复`);
  const key = `${comboKey(r.ingredients)}|${r.region}`;
  if (seen.has(key)) errors.push(`冲突：${seen.get(key)} 与 ${r.name} 同为 ${r.region} 且组合相同 ${r.ingredients.join('+')}`);
  else seen.set(key, r.name);
}

if (RECIPES.length !== 24) errors.push(`菜谱数量应为 24，实际 ${RECIPES.length}`);
if (usedIngredients.size !== INGREDIENT_POOL.length) {
  errors.push(`食材池未全覆盖：用到 ${usedIngredients.size}/${INGREDIENT_POOL.length}，缺 ${[...poolSet].filter(i => !usedIngredients.has(i)).join('、')}`);
}

// 检测“易混淆”是否真的是跨灶台同组合
const comboToRegions = {};
for (const r of RECIPES) {
  const k = comboKey(r.ingredients);
  (comboToRegions[k] ||= new Set()).add(r.region);
}
const confusingDishes = RECIPES.filter(r => r.difficulty === '易混淆');
for (const r of confusingDishes) {
  if (comboToRegions[comboKey(r.ingredients)].size < 2) {
    errors.push(`${r.name} 标记为易混淆，但它的组合在其它灶台没有同组合菜（无法构成混淆考点）`);
  }
}

// ---- 游戏逻辑不变量（与 main.js 的判定/发牌/计分契约对齐）----
// 1) 发牌可解性：手牌 = 目标全部食材 + 干扰项凑满 7 张，干扰项须取自「池 - 目标食材」
if (INGREDIENT_POOL.length < 7) {
  errors.push(`食材池只有 ${INGREDIENT_POOL.length} 种，不足 7 张手牌`);
}
for (const r of RECIPES) {
  if (INGREDIENT_POOL.length - r.ingredients.length < 7 - r.ingredients.length) {
    errors.push(`${r.name}：食材池剩余不足，无法凑满 7 张手牌`);
  }
}
// 2) 判定唯一性：正确组合+灶台必须命中且仅命中本题
for (const r of RECIPES) {
  const exact = RECIPES.filter(x => x.region === r.region && comboKey(x.ingredients) === comboKey(r.ingredients));
  if (exact.length !== 1 || exact[0].id !== r.id) {
    errors.push(`${r.name}：判定不唯一，同灶台同组合命中 ${exact.length} 道`);
  }
}
// 3) 目标提示不泄露地区：去前缀后不得残留 潮汕/广府/客家
for (const r of RECIPES) {
  const shown = displayNameOf(r);
  if (/潮汕|广府|客家/.test(shown)) errors.push(`${r.name}：提示名「${shown}」仍含地区词，会泄露灶台`);
  if (!shown) errors.push(`${r.name}：去前缀后菜名为空`);
}
// 4) 连击倍率曲线：1→1, 2→1.2, 3→1.5, 4+→2
const multExpect = [[1, 1], [2, 1.2], [3, 1.5], [4, 2], [9, 2]];
for (const [c, m] of multExpect) {
  if (comboMultiplier(c) !== m) errors.push(`连击倍率错误：连击 ${c} 应为 ×${m}，实际 ×${comboMultiplier(c)}`);
}
// 5) 难度曲线：0-2 招牌，3-5 易混淆，6+ 冷门
const diffExpect = [[0, '招牌'], [2, '招牌'], [3, '易混淆'], [5, '易混淆'], [6, '冷门'], [12, '冷门']];
for (const [n, d] of diffExpect) {
  if (difficultyForCorrectCount(n) !== d) errors.push(`难度曲线错误：答对 ${n} 题应抽「${d}」，实际「${difficultyForCorrectCount(n)}」`);
}

// 6) 菜品图片：必须指向本地静态资源且真实存在（避免远程生成占位图/缺失）
for (const r of RECIPES) {
  if (typeof r.image !== 'string' || !r.image.startsWith('./assets/food/')) {
    errors.push(`${r.name}：图片未指向本地资源（${r.image}）`);
    continue;
  }
  const file = path.resolve('public', r.image.replace(/^\.\//, ''));
  if (!fs.existsSync(file)) {
    errors.push(`${r.name}：缺少图片文件 ${r.image}`);
  } else if (fs.statSync(file).size < 100000) {
    errors.push(`${r.name}：图片疑似占位图（${fs.statSync(file).size}B）`);
  }
}

if (errors.length) {
  console.error('❌ 校验失败：\n' + errors.map(e => '  - ' + e).join('\n'));
  process.exit(1);
}
console.log(`✅ 菜谱校验通过：${RECIPES.length} 道菜，食材池 ${INGREDIENT_POOL.length} 种全覆盖，无同灶台同组合冲突。难度分布：招牌 ${diffCount['招牌']} / 易混淆 ${diffCount['易混淆']} / 冷门 ${diffCount['冷门']}`);
