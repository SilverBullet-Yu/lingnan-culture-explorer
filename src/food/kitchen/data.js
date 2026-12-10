/* 美食厨房：共享食材、12 道教学化简菜谱与每局点单规则。 */
export const GAME_DURATION_MS = 90000;
export const FOOD_STORAGE_KEY = 'lingnan-food-game';

export const CUISINES = [
  { id: 'yue', name: '粤菜', place: '广府', color: '#c85d43' },
  { id: 'hakka', name: '客家菜', place: '客家', color: '#57805d' },
  { id: 'chaoshan', name: '潮汕菜', place: '潮汕', color: '#b47a2a' },
];

export const INGREDIENTS = [
  { id: 'chicken', name: '鸡', group: 'protein' },
  { id: 'fish', name: '鲜鱼', group: 'seafood' },
  { id: 'rice', name: '米', group: 'staple' },
  { id: 'shrimp', name: '鲜虾', group: 'seafood' },
  { id: 'pork-mince', name: '猪肉馅', group: 'protein' },
  { id: 'pork-belly', name: '五花肉', group: 'protein' },
  { id: 'tofu', name: '豆腐', group: 'protein' },
  { id: 'bitter-melon', name: '苦瓜', group: 'vegetable' },
  { id: 'beef', name: '牛肉', group: 'protein' },
  { id: 'oyster', name: '鲜蚝', group: 'seafood' },
  { id: 'goose', name: '鹅肉', group: 'protein' },
  { id: 'egg', name: '鸡蛋', group: 'protein' },
  { id: 'rice-noodles', name: '粿条', group: 'staple' },
  { id: 'wonton-wrapper', name: '云吞皮', group: 'staple' },
  { id: 'sweet-potato-starch', name: '番薯粉', group: 'staple' },
  { id: 'preserved-mustard', name: '梅菜', group: 'vegetable' },
  { id: 'preserved-cabbage', name: '冬菜', group: 'vegetable' },
  { id: 'ginger', name: '姜', group: 'aromatic' },
  { id: 'sand-ginger', name: '沙姜', group: 'aromatic' },
  { id: 'scallion', name: '葱', group: 'aromatic' },
  { id: 'celery', name: '芹菜', group: 'vegetable' },
  { id: 'garlic', name: '蒜', group: 'aromatic' },
  { id: 'salt', name: '盐', group: 'seasoning' },
  { id: 'sugar', name: '糖', group: 'seasoning' },
  { id: 'soy-sauce', name: '酱油', group: 'seasoning' },
  { id: 'fish-sauce', name: '鱼露', group: 'seasoning' },
  { id: 'oil', name: '食用油', group: 'seasoning' },
  { id: 'sausage', name: '腊肠', group: 'protein' },
  { id: 'lu-spices', name: '潮汕卤料', group: 'aromatic' },
];

export const INGREDIENT_MAP = Object.fromEntries(INGREDIENTS.map(item => [item.id, item]));
export const CUISINE_MAP = Object.fromEntries(CUISINES.map(item => [item.id, item]));

const prep = (id, label, hint = '') => ({ id, label, hint, type: 'prep' });
const cook = (id, label, seconds, method, grace = 2.5) => ({ id, label, method, seconds, grace, type: 'cook' });
const plate = (id = 'plate', label = '装盘') => ({ id, label, type: 'plate' });

export const RECIPES = [
  {
    id: 'white-cut-chicken', cuisine: 'yue', name: '白切鸡', short: '皮爽肉滑，吃鸡肉本味',
    ingredients: ['chicken', 'ginger', 'scallion', 'salt', 'oil'],
    steps: [
      cook('poach', '温水浸煮', 2.4, '小火浸熟'),
      prep('cool', '浸凉「过冷河」', '让鸡皮收紧，形成爽口口感'),
      prep('chop', '斩件'),
      prep('dip', '调姜葱蘸汁'),
      plate(),
    ],
    culture: '白切鸡重视浸熟与浸凉，火候以刚熟为目标。姜葱蘸汁提香而不盖住鸡肉本味，体现粤菜对鲜味的追求。',
  },
  {
    id: 'steamed-fish', cuisine: 'yue', name: '清蒸鱼', short: '清蒸留鲜，热油激香',
    ingredients: ['fish', 'ginger', 'scallion', 'soy-sauce', 'oil'],
    steps: [
      prep('score', '改刀铺姜'),
      cook('steam', '大火清蒸', 2.1, '清蒸'),
      prep('season', '铺葱、淋豉油'),
      cook('hot-oil', '烧热油激香', 0.9, '淋热油', 2),
      plate(),
    ],
    culture: '清蒸鱼用姜去腥、清蒸留鲜，最后以热油激发葱香。游戏把蒸制与淋油拆成两段，帮助观察粤菜“鲜”和“香”的层次。',
  },
  {
    id: 'claypot-rice', cuisine: 'yue', name: '广式煲仔饭', short: '米香、腊味香与锅底饭焦',
    ingredients: ['rice', 'sausage', 'chicken', 'soy-sauce', 'oil'],
    steps: [
      prep('soak-rice', '浸米'),
      cook('boil-rice', '煲煮收水', 2.2, '砂煲煮饭'),
      prep('add-meat', '铺腊肠和鸡'),
      cook('braise-rice', '加盖焖熟', 2, '小火焖熟'),
      prep('season-rice', '淋豉油调味'),
      plate('serve-pot', '原煲上桌'),
    ],
    culture: '煲仔饭让米吸收腊味与肉香，锅底形成的饭焦讲究香而不苦。游戏中的“饭焦”是风味目标，不是操作超时造成的烧焦失败。',
  },
  {
    id: 'shrimp-wonton', cuisine: 'yue', name: '鲜虾云吞', short: '鲜虾肉馅配薄皮',
    ingredients: ['shrimp', 'pork-mince', 'wonton-wrapper', 'scallion', 'salt'],
    steps: [
      prep('season-mince', '虾仁肉馅调味'),
      prep('wrap', '包云吞'),
      cook('boil-wonton', '水煮云吞', 1.8, '水煮'),
      plate('bowl-wonton', '加汤装碗'),
    ],
    culture: '广式鲜虾云吞以薄皮包裹鲜虾与肉馅，汤清而味鲜。它既能单独成碗，也常见于云吞面，是广式面点与街巷饮食的代表之一。',
  },
  {
    id: 'salt-baked-chicken', cuisine: 'hakka', name: '盐焗鸡', short: '以热盐传热，咸香入味',
    ingredients: ['chicken', 'sand-ginger', 'salt', 'oil'],
    steps: [
      prep('rub-salt', '沙姜盐抹匀'),
      prep('wrap-chicken', '用纱纸包鸡'),
      cook('salt-bake', '热盐焗熟', 2.7, '盐焗'),
      prep('shred-chicken', '拆骨撕件'),
      plate(),
    ],
    culture: '盐焗鸡用纸隔开鸡与热盐，再利用盐传热焗熟，沙姜带来鲜明香气。与白切鸡对比，可以观察同一种食材如何因传热方式不同而形成不同风味。',
  },
  {
    id: 'stuffed-tofu', cuisine: 'hakka', name: '酿豆腐', short: '把馅“酿”进豆腐，再煎焖',
    ingredients: ['tofu', 'pork-mince', 'scallion', 'soy-sauce', 'oil'],
    steps: [
      prep('mix-tofu-filling', '调肉馅'),
      prep('stuff-tofu', '把馅酿入豆腐'),
      cook('fry-tofu', '煎制定型', 1.5, '煎制'),
      cook('braise-tofu', '加水焖熟', 1.8, '煎后焖熟'),
      plate(),
    ],
    culture: '“酿”是把调好的馅填入另一种食材。酿豆腐先煎定型再焖熟，外层带煎香、内部保持软嫩，是客家家常与宴席中都常见的菜式。',
  },
  {
    id: 'pork-with-mustard', cuisine: 'hakka', name: '梅菜扣肉', short: '五花肉与梅菜同蒸',
    ingredients: ['pork-belly', 'preserved-mustard', 'ginger', 'soy-sauce', 'sugar', 'oil'],
    steps: [
      cook('blanch-pork', '五花肉焯水', 1.2, '焯水', 2),
      cook('fry-skin', '煎香肉皮', 1.3, '煎皮', 2),
      prep('slice-pork', '切片'),
      prep('bowl-pork', '与梅菜装碗'),
      cook('steam-pork', '蒸透入味', 2.2, '蒸制'),
      plate('invert-pork', '扣入盘中'),
    ],
    culture: '梅菜扣肉将五花肉与梅菜同蒸，肉香与咸甜的菜香相互融合，最后扣盘成形。多道工序体现了客家宴席菜的丰足与细致。',
  },
  {
    id: 'stuffed-bitter-melon', cuisine: 'hakka', name: '酿苦瓜', short: '清苦与咸香相遇',
    ingredients: ['bitter-melon', 'pork-mince', 'scallion', 'soy-sauce', 'oil'],
    steps: [
      prep('clean-melon', '去瓤、调馅'),
      prep('stuff-melon', '把馅酿入苦瓜'),
      cook('fry-melon', '煎制定型', 1.5, '煎制'),
      cook('braise-melon', '加水焖熟', 1.8, '煎后焖熟'),
      plate(),
    ],
    culture: '酿苦瓜与酿豆腐共享“填馅、煎定型、再焖熟”的思路，但苦瓜带来清苦回味，与肉馅咸香形成对比，适合放在一起理解“酿”的变化。',
  },
  {
    id: 'oyster-omelette', cuisine: 'chaoshan', name: '蚝烙', short: '外脆内嫩，配鱼露提鲜',
    ingredients: ['oyster', 'sweet-potato-starch', 'egg', 'scallion', 'fish-sauce', 'oil'],
    steps: [
      prep('mix-starch', '番薯粉调浆'),
      prep('mix-oyster', '拌入鲜蚝和葱'),
      cook('fry-oyster', '下锅煎烙', 1.6, '煎烙'),
      cook('add-egg', '淋蛋、翻面', 1.2, '淋蛋复煎', 2),
      plate('serve-oyster', '装盘配鱼露'),
    ],
    culture: '蚝烙用番薯粉浆包住鲜蚝，煎后外层带脆、内部仍嫩，常以鱼露蘸食。番薯粉和鱼露共同构成容易辨认的潮汕风味。',
  },
  {
    id: 'beef-ball-noodles', cuisine: 'chaoshan', name: '牛肉丸粿条汤', short: '弹牙肉丸配米香粿条',
    ingredients: ['beef', 'rice-noodles', 'celery', 'salt', 'fish-sauce'],
    steps: [
      prep('pound-beef', '牛肉捶打起胶'),
      prep('shape-balls', '挤出牛肉丸'),
      cook('boil-balls', '水煮肉丸', 1.8, '水煮'),
      cook('warm-noodles', '粿条焯热', 1, '快速焯热', 2),
      plate('bowl-noodles', '加清汤、撒芹菜装碗'),
    ],
    culture: '牛肉经反复捶打起胶，形成肉丸的弹性；粿条是米制主食。清汤、肉丸、粿条与芹菜组合，展现潮汕小吃对口感和鲜味的重视。',
  },
  {
    id: 'braised-goose', cuisine: 'chaoshan', name: '潮汕卤鹅', short: '卤汤浸熟，再浸泡入味',
    ingredients: ['goose', 'ginger', 'garlic', 'lu-spices', 'soy-sauce', 'sugar', 'salt'],
    steps: [
      cook('blanch-goose', '鹅肉焯水', 1.2, '焯水', 2),
      prep('make-brine', '调潮汕卤汤'),
      cook('simmer-goose', '卤汤浸卤', 2.2, '小火浸卤'),
      cook('soak-goose', '离火浸泡入味', 1.5, '浸泡入味'),
      prep('chop-goose', '斩件'),
      plate(),
    ],
    culture: '潮汕卤鹅重视卤汤的香气与浸煮后的入味，南姜等香料常与酱油、蒜等共同构成地方卤香。游戏用“浸卤＋浸泡”表现风味形成的过程。',
  },
  {
    id: 'shrimp-congee', cuisine: 'chaoshan', name: '鲜虾砂锅粥', short: '生米现熬，米粒开花',
    ingredients: ['rice', 'shrimp', 'preserved-cabbage', 'celery', 'ginger', 'salt'],
    steps: [
      cook('boil-congee', '生米加水熬煮', 2.1, '砂锅熬粥'),
      prep('add-shrimp', '加入鲜虾、冬菜和姜'),
      cook('cook-shrimp', '再煮到虾熟', 1.6, '续煮'),
      plate('bowl-congee', '撒芹菜、装碗'),
    ],
    culture: '潮汕砂锅粥常用生米现熬，米粒逐渐开花而汤粥融合。鲜虾提供鲜味，冬菜与芹菜带来咸香和清爽香气，是夜宵餐桌上的常见选择。',
  },
].map(recipe => ({
  ...recipe,
  art: `assets/food/dishes.svg#${recipe.id}`,
  cookCount: recipe.steps.filter(step => step.type === 'cook').length,
}));

export const RECIPE_MAP = Object.fromEntries(RECIPES.map(recipe => [recipe.id, recipe]));

export function shuffle(list, random = Math.random) {
  const result = list.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/* 每个菜系抽两道；客家“双酿”不同时进入一局，保留更多风味差异。 */
export function createRoundMenu(random = Math.random) {
  const menu = CUISINES.flatMap(cuisine => {
    const pool = RECIPES.filter(recipe => recipe.cuisine === cuisine.id);
    const picked = shuffle(pool, random).slice(0, 2);
    if (cuisine.id === 'hakka' && picked.some(recipe => recipe.id === 'stuffed-tofu') && picked.some(recipe => recipe.id === 'stuffed-bitter-melon')) {
      const replacement = pool.find(recipe => recipe.id !== 'stuffed-tofu' && recipe.id !== 'stuffed-bitter-melon' && recipe.id !== picked[0].id);
      picked[1] = replacement;
    }
    return picked;
  });
  return menu;
}

/* 每三单覆盖三个菜系；同一菜系内部交替使用本局两道菜，因此前六单正好覆盖菜单。 */
export function createOrderPlanner(menu, random = Math.random) {
  const byCuisine = Object.fromEntries(CUISINES.map(cuisine => [cuisine.id, menu.filter(recipe => recipe.cuisine === cuisine.id)]));
  const cursors = Object.fromEntries(CUISINES.map(cuisine => [cuisine.id, 0]));
  let queue = [];
  let lastCuisine = '';
  return function nextRecipe() {
    if (!queue.length) {
      queue = shuffle(CUISINES.map(cuisine => cuisine.id), random);
      if (queue[0] === lastCuisine) [queue[0], queue[1]] = [queue[1], queue[0]];
    }
    const cuisine = queue.shift();
    const pair = byCuisine[cuisine];
    const recipe = pair[cursors[cuisine] % pair.length];
    cursors[cuisine] += 1;
    lastCuisine = cuisine;
    return recipe;
  };
}

export function makeIngredientOptions(recipe, random = Math.random) {
  const required = recipe.ingredients.slice();
  const decoys = shuffle(INGREDIENTS.filter(item => !required.includes(item.id)), random).slice(0, 2).map(item => item.id);
  return shuffle(required.concat(decoys), random);
}

export function ingredientArt(id) {
  const item = INGREDIENT_MAP[id];
  return `assets/food/ingredients.svg#${item ? item.group : 'seasoning'}`;
}
