/* 岭南美食合成猜菜：菜谱数据。
 * 契约：同一灶台(region) + 同一食材组合(combo)必须唯一对应一道菜。
 * 每道菜带 image 字段（生成图 URL，landscape_4_3），用于目标旁缩略图 + 文化卡大图。
 */
export const INGREDIENT_POOL = [
  '米', '面粉', '猪肉', '海鱼', '虾', '豆腐', '青菜', '腌菜', '茄子',
  '蒜末', '玉米', '萝卜', '笋干', '牛肉', '鸡蛋', '腌汁酱料', '蜜汁腌料', '艾叶', '萝卜干',
];

export const REGIONS = [
  { id: '潮汕', label: '潮汕灶台', color: '#2374AB', effect: '卤水气泡' },
  { id: '广府', label: '广府灶台', color: '#607866', effect: '蒸笼白雾' },
  { id: '客家', label: '客家灶台', color: '#A67C52', effect: '砂锅火光' },
];

/* 菜品图片：使用本地静态资源（由 scripts/fetch-food-images.mjs 一次性生成），
 * 不再依赖远程生成 API，避免占位图/限流导致部分图片显示不出来。 */
const localImage = (id) => `./assets/food/${id}.jpg`;

export const RECIPES = [
  // ---- 潮汕 ----
  { id: 'chaoshan-yufan', name: '鱼饭', region: '潮汕', ingredients: ['海鱼', '腌菜', '青菜'], difficulty: '招牌', culture: '靠海渔获丰盛，盐水煮熟海鱼，古时渔民直接当主食。',
    image: localImage('chaoshan-yufan') },
  { id: 'chaoshan-luzhurou', name: '潮汕卤猪肉', region: '潮汕', ingredients: ['猪肉', '腌菜', '青菜'], difficulty: '易混淆', culture: '潮汕卤水是家族老方子，逢年过节宴席必备。',
    image: localImage('chaoshan-luzhurou') },
  { id: 'chaoshan-guotiao', name: '粿条', region: '潮汕', ingredients: ['米', '青菜', '牛肉'], difficulty: '招牌', culture: '米浆蒸制切条，潮汕早餐、夜宵经典主食。',
    image: localImage('chaoshan-guotiao') },
  { id: 'chaoshan-yuwan', name: '潮汕鱼丸', region: '潮汕', ingredients: ['海鱼', '面粉'], difficulty: '招牌', culture: '手工捶打鱼肉，Q弹爽口，常用于汤粉。',
    image: localImage('chaoshan-yuwan') },
  { id: 'chaoshan-zaxian', name: '杂咸', region: '潮汕', ingredients: ['海鱼', '腌菜', '米'], difficulty: '冷门', culture: '潮汕白粥搭档，各式腌小菜，是海边人家日常。',
    image: localImage('chaoshan-zaxian') },
  { id: 'chaoshan-shaguozhou', name: '潮汕砂锅粥', region: '潮汕', ingredients: ['米', '海鱼', '虾'], difficulty: '冷门', culture: '海鲜入粥慢熬，潮汕夜粥档的暖胃招牌。',
    image: localImage('chaoshan-shaguozhou') },
  { id: 'chaoshan-zhaxiabing', name: '潮汕炸虾饼', region: '潮汕', ingredients: ['虾', '面粉', '鸡蛋'], difficulty: '冷门', culture: '薯粉浆裹鲜虾炸制，外酥里嫩，街头小吃。',
    image: localImage('chaoshan-zhaxiabing') },
  { id: 'chaoshan-yanxia', name: '潮汕生腌', region: '潮汕', ingredients: ['虾', '海鱼', '腌汁酱料'], difficulty: '冷门', culture: '生腌海鲜鲜甜，潮汕人配粥下饭的神器。',
    image: localImage('chaoshan-yanxia') },

  // ---- 广府 ----
  { id: 'yuefu-changfen', name: '布拉肠粉', region: '广府', ingredients: ['米', '虾', '猪肉', '青菜', '鸡蛋'], difficulty: '招牌', culture: '广府早茶经典，薄透米浆，滑嫩鲜香。',
    image: localImage('yuefu-changfen') },
  { id: 'yuefu-chashao', name: '广府叉烧', region: '广府', ingredients: ['猪肉', '蜜汁腌料', '腌菜'], difficulty: '招牌', culture: '广府烧腊代表，蜜汁香甜，一盅两件常客。',
    image: localImage('yuefu-chashao') },
  { id: 'yuefu-baizhuocaixin', name: '白灼菜心', region: '广府', ingredients: ['青菜', '蒜末'], difficulty: '冷门', culture: '讲究原味清鲜，简单白灼，突出食材本味。',
    image: localImage('yuefu-baizhuocaixin') },
  { id: 'yuefu-hefen', name: '河粉', region: '广府', ingredients: ['米', '青菜', '猪肉'], difficulty: '招牌', culture: '珠三角河涌地带诞生，常用来干炒牛河。',
    image: localImage('yuefu-hefen') },
  { id: 'yuefu-laohuotang', name: '老火排骨汤', region: '广府', ingredients: ['猪肉', '玉米', '萝卜'], difficulty: '招牌', culture: '广府人煲汤讲究火候。玉米和萝卜慢慢煮出清甜，和排骨的鲜味融在一起。',
    image: localImage('yuefu-laohuotang') },
  { id: 'yuefu-xiajiao', name: '广府虾饺', region: '广府', ingredients: ['虾', '面粉', '猪肉'], difficulty: '招牌', culture: '澄面包鲜虾，广府早茶四大天王之一。',
    image: localImage('yuefu-xiajiao') },
  { id: 'yuefu-yutoudoufutang', name: '广府鱼头豆腐汤', region: '广府', ingredients: ['海鱼', '豆腐', '青菜'], difficulty: '冷门', culture: '鱼头滚豆腐，广府家常奶白鲜汤。',
    image: localImage('yuefu-yutoudoufutang') },
  { id: 'yuefu-xiajiangqiezi', name: '广府虾酱茄子', region: '广府', ingredients: ['茄子', '虾', '猪肉'], difficulty: '冷门', culture: '虾酱焖茄子，惹味下饭的广府小菜。',
    image: localImage('yuefu-xiajiangqiezi') },
  { id: 'yuefu-xianxiayuntun', name: '广府鲜虾云吞', region: '广府', ingredients: ['猪肉', '虾', '面粉', '青菜'], difficulty: '招牌', culture: '薄皮裹鲜虾，广府面食的经典鲜味。',
    image: localImage('yuefu-xianxiayuntun') },

  // ---- 客家 ----
  { id: 'hakka-niangdoufu', name: '酿豆腐', region: '客家', ingredients: ['豆腐', '猪肉', '蒜末'], difficulty: '招牌', culture: '南迁山区缺面食，肉馅酿豆腐替代饺子，承载乡愁。',
    image: localImage('hakka-niangdoufu') },
  { id: 'hakka-meicai', name: '梅菜扣肉', region: '客家', ingredients: ['猪肉', '腌菜', '青菜'], difficulty: '易混淆', culture: '客家经典硬菜，梅菜耐储存，适合山居生活。',
    image: localImage('hakka-meicai') },
  { id: 'hakka-ban', name: '客家粄', region: '客家', ingredients: ['艾叶', '米', '猪肉', '萝卜干'], difficulty: '招牌', culture: '客家粄种类繁多，节庆祭祀、待客都会制作。',
    image: localImage('hakka-ban') },
  { id: 'hakka-sungan', name: '笋干焖肉', region: '客家', ingredients: ['猪肉', '蒜末', '笋干'], difficulty: '冷门', culture: '山区笋多，晒成笋干焖肉，咸香下饭。',
    image: localImage('hakka-sungan') },
  { id: 'hakka-niangqiezi', name: '客家酿茄子', region: '客家', ingredients: ['茄子', '猪肉', '蒜末'], difficulty: '招牌', culture: '和酿豆腐同源，是客家"酿"文化的延伸。',
    image: localImage('hakka-niangqiezi') },
  { id: 'hakka-doufuban', name: '客家豆腐粄', region: '客家', ingredients: ['米', '豆腐', '青菜', '猪肉'], difficulty: '冷门', culture: '米浆入豆腐蒸制，客家粗粮细作的点心。',
    image: localImage('hakka-doufuban') },
  { id: 'hakka-qingcaidoufu', name: '客家青菜豆腐汤', region: '客家', ingredients: ['豆腐', '青菜'], difficulty: '冷门', culture: '山居清淡家常，豆腐青菜一锅鲜。',
    image: localImage('hakka-qingcaidoufu') },
];

export const RECIPE_MAP = Object.fromEntries(RECIPES.map(r => [r.id, r]));

/* 规范组合键：食材排序后用 "|" 连接，任意长度下 [a,b,c] 与 [c,b,a] 等价 */
export function comboKey(ingredients) {
  return [...ingredients].sort().join('|');
}

/* 目标提示用的"去地区前缀"菜名，避免直接泄露答案灶台 */
export function displayNameOf(recipe) {
  return recipe.name.replace(/^(潮汕|广府|客家)/, '') || recipe.name;
}

/* 难度 -> 累计答对题数区间（含下界） */
export function difficultyForCorrectCount(correct) {
  if (correct <= 2) return '招牌';
  if (correct <= 5) return '易混淆';
  return '冷门';
}

/* 连击倍率：连续答对 2→1.2，3→1.5，4 及以上→2；首对(连击1)为 1 */
export function comboMultiplier(combo) {
  if (combo >= 4) return 2;
  if (combo === 3) return 1.5;
  if (combo === 2) return 1.2;
  return 1;
}
