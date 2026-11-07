/* 岭南游纪 v0.4 回归断言（交接文档 §6-10：55 项一次性 CDP 脚本的固化替代）。
   本文件固定跑 ?map=svg（二维 SVG 地图链路，2026-11-04 起，3D 接入后隔离）；
   三维链路的 7 组断言另见 tests/e2e-3d.spec.js。两条链路合跑 24 组全通过。
   覆盖：首屏样本、地图与地区边界（1 开放 + 5 未开放）、路线/场景/任务/答疑、
   收藏笔记、4 秒自动完成与无效地址守卫、路线完成判定与 F-12 级联删除、
   跟读录音（伪麦克风）、动效与释义设置持久、清除全部、地图懒加载。
   注意：4 秒自动完成依赖页签可见——Playwright headless 页签 visibilityState 为 visible，
   断言前显式校验一次（交接文档 §5 陷阱）。 */
import { test, expect } from '@playwright/test';

/* 回归断言固定跑 SVG 地图模式（?map=svg）：三维模式另由 tests/e2e-3d.spec.js 覆盖。
   两条链路互不干扰——SVG 路径断言、地区悬停与 TopoJSON 懒加载都依赖 SVG 地图本体。 */
const APP = '/?map=svg';
const PROGRESS = 'lingnan-progress';
const RESULTS = 'lingnan-task-results';
const ROUTE_DONE = 'lingnan-route-completed';

async function ls(page, key) {
  return page.evaluate((k) => localStorage.getItem(k), key);
}
async function jsonKey(page, key) {
  const raw = await ls(page, key);
  return raw ? JSON.parse(raw) : null;
}
function acceptDialogs(page) {
  page.on('dialog', (d) => d.accept());
}
/* 逐个打开场景并点「标记为完成」（避开 4 秒等待） */
async function markDone(page, sceneId) {
  await page.goto(APP + '#scene/' + sceneId);
  const done = page.locator('#done');
  await expect(done).toHaveText(/标记为完成/);
  await done.click();
  await expect(done).toHaveText(/已完成/);
}

test('首屏：免注册、真实样本、提示条与地图渲染', async ({ page }) => {
  await page.goto(APP);
  await expect(page.locator('.brand')).toContainText('岭南');
  await expect(page.locator('#lingnan-storage-notice')).toContainText('本机');
  await expect(page.locator('.home-sample h2')).toContainText('一盅两件：广州早茶');
  /* 地图双路径渲染：首屏直接拼 SVG path，不等种子数据 */
  await expect(page.locator('#replica-map path').first()).toBeAttached();
  expect(await page.locator('#replica-map path').count()).toBeGreaterThan(50);
  /* 样本可交互：展开方言表达卡出现七字段 */
  await page.getByText('展开方言表达卡').click();
  await expect(page.locator('.home-sample .fact b').filter({ hasText: '说话人' })).toBeVisible();
  /* 首次提示条可关闭并留痕 */
  await page.locator('#lingnan-storage-notice button').click();
  await expect(page.locator('#lingnan-storage-notice')).toHaveCount(0);
  expect(await ls(page, 'lingnan-notice-dismissed')).toBeTruthy();
});

test('导航与内容边界：1 个开放 + 5 个未开放（含梅州、潮汕更名）', async ({ page }) => {
  await page.goto(APP + '#regions');
  await expect(page.locator('.region-card')).toHaveCount(6);
  await expect(page.locator('.region-card.region-locked')).toHaveCount(5);
  /* 未开放地区页：可见简介、不可进入（无场景/路线链接）。
     先断言唯一 h1 等页面切换完成——VT 渲染晚一帧，旧列表页与地区页都有 .region-status，
     直接断言 chip 会在旧页面上 strict violation 中断 */
  for (const [rid, name] of [['region-fs', '佛山'], ['region-cz', '潮汕'], ['region-mz', '梅州']]) {
    await page.goto(APP + '#region/' + rid);
    await expect(page.locator('h1')).toContainText(name);
    await expect(page.locator('.region-status')).toHaveText('未开放');
    await expect(page.locator('.region-coming-soon')).toBeVisible();
    expect(await page.locator('a[href^="#scene/"]').count()).toBe(0);
    expect(await page.locator('a[href^="#route/"]').count()).toBe(0);
  }
  /* 客家文化页列出梅州入口 */
  await page.goto(APP + '#culture/kejia');
  await expect(page.locator('a[href*="region-mz"]')).toHaveCount(1);
  /* 主题索引：七类全展示、空主题有空态 */
  await page.goto(APP + '#topics');
  await expect(page.getByText('地方饮食')).toBeVisible();
  await expect(page.getByText('该主题暂无路线')).toHaveCount(4);
});

test('无效地址引导：#foo、#route/unknown、#scene/unknown', async ({ page }) => {
  for (const bad of ['foo', 'route/unknown', 'scene/unknown']) {
    await page.goto(APP + '#' + bad);
    await expect(page.getByText(/没有找到这个/)).toBeVisible();
    await expect(page.locator('a[href="#home"]').first()).toBeVisible();
  }
});

test('路线详情与场景四要素、方言卡、释义切换', async ({ page }) => {
  await page.goto(APP + '#route/route-arcade-market');
  await expect(page.locator('h1')).toContainText('骑楼与市井');
  /* 5 张场景卡 + 5 张任务卡 + 1 个「开始第一站」主按钮都链到场景 */
  expect(await page.locator('a[href^="#scene/"]').count()).toBe(11);
  await expect(page.getByText('0/5 个场景已完成')).toBeVisible();

  await page.goto(APP + '#scene/scene-gz-tea');
  await expect(page.locator('h1')).toContainText('一盅两件：广州早茶');
  for (const key of ['地点', '人物', '物件']) {
    await expect(page.locator('.fact b').filter({ hasText: key }).first()).toBeVisible();
  }
  expect(await page.locator('.player').count()).toBeGreaterThanOrEqual(3);
  /* 方言卡七字段 + 中英释义切换 */
  await expect(page.locator('.language .fact b').filter({ hasText: '来源地区' })).toBeVisible();
  await page.locator('#phrase-lang').click();
  await expect(page.locator('.phrase-meaning')).toContainText('Meaning (EN)');
  expect(await jsonKey(page, 'lingnan-settings')).toMatchObject({ phraseLang: 'en' });
  /* 刷新后释义语言保留 */
  await page.reload();
  await expect(page.locator('.phrase-meaning')).toContainText('Meaning (EN)');
  /* 上一站/下一站导航存在 */
  expect(await page.locator('.scene-nav a').count()).toBeGreaterThanOrEqual(1);
});

test('任务作答：空提交提示、作答提交、结果入库', async ({ page }) => {
  await page.goto(APP + '#scene/scene-gz-tea');
  /* 未选选项就提交 → 页内提示 */
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('请先选择一个选项');
  /* 选择后提交 → 正误与解释，结果写入本机 */
  await page.locator('.option').first().click();
  await expect(page.locator('.option').first()).toHaveClass(/selected/);
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toBeVisible();
  await expect(page.locator('#task-result')).toContainText(/回答正确|回答错误/);
  const results = await jsonKey(page, RESULTS);
  expect(results && results['task-01']).toBeTruthy();
  /* 重新提交按钮与结果留存 */
  await expect(page.locator('#task-submit')).toHaveText(/重新提交/);
});

test('路线完成判定与成果（5 场景 + ≥1 次提交）', async ({ page }) => {
  for (const sid of ['scene-gz-qilou', 'scene-gz-xiguan', 'scene-gz-dimsum', 'scene-gz-service', 'scene-gz-yueju']) {
    await markDone(page, sid);
  }
  expect(Object.keys(await jsonKey(page, PROGRESS))).toHaveLength(5);
  /* 只有进度没有提交 → 路线未完成（routeDone 键存在但为空对象） */
  expect(Object.keys((await jsonKey(page, ROUTE_DONE)) || {})).toHaveLength(0);
  /* 提交 1 次任务 → 路线完成并出成果 */
  await page.goto(APP + '#scene/scene-gz-qilou');
  await page.locator('.option').first().click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toBeVisible();
  const routeDone = await jsonKey(page, ROUTE_DONE);
  expect(routeDone && routeDone['route-arcade-market']).toBeTruthy();
  /* 我的探索：成果卡与统计 */
  await page.goto(APP + '#me');
  await expect(page.getByText('骑楼与市井 · 已完成')).toBeVisible();
  await expect(page.locator('.grid.cols4').getByText('1/2')).toBeVisible();
});

test('F-12 级联删除：移除场景进度清除任务结果并撤销路线成果', async ({ page }) => {
  acceptDialogs(page);
  let dialogMessage = '';
  page.on('dialog', (d) => { dialogMessage = d.message(); });
  for (const sid of ['scene-gz-tea', 'scene-gz-arcade', 'scene-gz-bye', 'scene-fs-market', 'scene-cz-gongfu']) {
    await markDone(page, sid);
  }
  await page.goto(APP + '#scene/scene-gz-tea');
  await page.locator('.option').first().click();
  await page.locator('#task-submit').click();
  expect((await jsonKey(page, ROUTE_DONE))['route-food-street']).toBeTruthy();

  /* 我的探索 → 移除第一条场景记录（完成顺序第一 = gz-tea） */
  await page.goto(APP + '#me');
  await page.locator('button[data-remove]').first().click();
  await expect(dialogMessage).toMatch(/任务/);
  const progress = await jsonKey(page, PROGRESS);
  const removed = ['scene-gz-tea', 'scene-gz-arcade', 'scene-gz-bye', 'scene-fs-market', 'scene-cz-gongfu']
    .find((id) => !(progress && progress[id]));
  expect(removed, '应恰好移除一个场景').toBeTruthy();
  const sceneToTask = {
    'scene-gz-tea': 'task-01', 'scene-gz-arcade': 'task-02', 'scene-gz-bye': 'task-05',
    'scene-fs-market': 'task-03', 'scene-cz-gongfu': 'task-04',
  };
  const results = await jsonKey(page, RESULTS);
  expect(results && results[sceneToTask[removed]]).toBeFalsy();
  expect(Object.keys((await jsonKey(page, ROUTE_DONE)) || {})).toHaveLength(0);
});

test('收藏与笔记：场景/表达收藏、笔记写入与我的探索展示', async ({ page }) => {
  await page.goto(APP + '#scene/scene-gz-tea');
  await page.locator('aside button[data-fav]').click();
  await expect(page.locator('aside button[data-fav]')).toHaveText(/已收藏场景/);
  await page.locator('.language button[data-fav]').click();
  await expect(page.locator('.language button[data-fav]')).toHaveText(/已收藏这句表达/);
  const favorites = await ls(page, 'lingnan-favorites');
  expect(favorites).toContain('scene-gz-tea');
  /* 笔记写入并持久 */
  await page.locator('#note-text').fill('好想亲眼看看搭台供桌。');
  await page.locator('aside button[data-note]').click();
  await expect(page.locator('aside button[data-note]')).toHaveText(/更新笔记/);
  expect(await ls(page, 'lingnan-notes')).toContain('好想亲眼看看搭台供桌');
  /* 我的探索集中可见 */
  await page.goto(APP + '#me');
  await expect(page.getByText('好想亲眼看看搭台供桌')).toBeVisible();
});

test('场景答疑：建议问题命中附来源，超范围统一兜底', async ({ page }) => {
  await page.goto(APP + '#scene/scene-gz-tea');
  await page.locator('.qa-suggest-btn').first().click();
  await expect(page.locator('#qa-result')).toContainText('来源');
  await page.locator('#qa-input').fill('今天股市行情如何？');
  await page.locator('#qa-form button[type="submit"]').click();
  await expect(page.locator('#qa-result')).toContainText('当前内容暂未覆盖');
  /* 空问题有页内提示 */
  await page.locator('#qa-input').fill('');
  await page.locator('#qa-form button[type="submit"]').click();
  await expect(page.locator('#qa-result')).toContainText('请先输入一个问题');
});

test('4 秒自动完成有效场景；无效地址不写进度（前台页签守卫）', async ({ page }) => {
  await page.goto(APP + '#scene/scene-gz-xiguan');
  expect(await page.evaluate(() => document.visibilityState)).toBe('visible');
  await page.waitForTimeout(4600);
  const progress = await jsonKey(page, PROGRESS);
  expect(progress && progress['scene-gz-xiguan']).toBeTruthy();
  /* 不存在的场景不产生垃圾进度键（scheduleAutoDone 守卫） */
  await page.goto(APP + '#scene/definitely-not-real');
  await expect(page.getByText(/没有找到这个/)).toBeVisible();
  await page.waitForTimeout(1200);
  const after = await jsonKey(page, PROGRESS);
  expect(after && after['definitely-not-real']).toBeFalsy();
});

test('跟读录音（伪麦克风）：录制、保存 IndexedDB、我的探索可见', async ({ page }) => {
  await page.goto(APP + '#scene/scene-gz-tea');
  const rec = page.locator('.rec-btn');
  await rec.click();
  await expect(page.locator('#rec-status')).not.toHaveText('未开始');
  await page.waitForTimeout(1500);
  await rec.click();
  await expect(page.locator('#rec-result')).toBeVisible();
  await page.locator('[data-rec-act="save"]').click();
  /* 我的探索 · 跟读录音 出现记录与清空入口 */
  await page.goto(APP + '#me');
  await expect(page.locator('#takes-clear')).toBeVisible();
  await expect(page.locator('#takes-list')).not.toContainText('正在加载录音记录');
});

test('动效开关与设置持久、清除全部保留设置并重现提示条', async ({ page }) => {
  await page.goto(APP);
  /* 减少动效 → 根类 + 设置持久 */
  await page.locator('header button', { hasText: '减少动效' }).click();
  const hasClass = await page.evaluate(
    () => document.documentElement.classList.contains('reduced-motion') || document.body.classList.contains('reduced-motion'),
  );
  expect(hasClass).toBeTruthy();
  expect(await ls(page, 'lingnan-settings')).toContain('motion');
  await page.reload();
  const stillOn = await page.evaluate(
    () => document.documentElement.classList.contains('reduced-motion') || document.body.classList.contains('reduced-motion'),
  );
  expect(stillOn).toBeTruthy();
  /* 造一些学习数据，再清除全部 */
  await markDone(page, 'scene-gz-tea');
  await page.goto(APP + '#me');
  acceptDialogs(page);
  await page.locator('#clear-all').click();
  /* clearAll 是异步（先清 IndexedDB 再清 localStorage 并 reload）；
     统计从 1/10 变 0/10 是清空+刷新完成后的唯一性信号（并行跑时渲染可能偏慢，放宽到 10s） */
  await expect(page.locator('.grid.cols4').getByText('0/10')).toBeVisible({ timeout: 10000 });
  /* 学习键清空（刷新后 init 会把键重建为空对象/空数组，而非删除键） */
  expect(Object.keys((await jsonKey(page, PROGRESS)) || {})).toHaveLength(0);
  expect(((await jsonKey(page, 'lingnan-favorites')) || []).length).toBe(0);
  /* 界面设置保留 */
  const settings = await ls(page, 'lingnan-settings');
  expect(settings).toContain('motion');
  /* 首次提示条重新出现 */
  await page.goto(APP);
  await expect(page.locator('#lingnan-storage-notice')).toContainText('本机');
});

test('地图视角交互触发 TopoJSON 懒加载（独立 chunk）', async ({ page }) => {
  await page.goto(APP);
  await expect(page.locator('#replica-map path').first()).toBeAttached();
  /* 第一次视角交互（工具按钮缩放）触发动态 import('../data/geo.topo.json') → 构建产物 geo.topo-*.js */
  await page.locator('[data-map-action="zoom-in"]').click();
  await page.waitForTimeout(900);
  const names = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name));
  expect(names.some((n) => n.includes('geo.topo')), '视角交互后应懒加载 TopoJSON chunk').toBeTruthy();
});

test('本机数据键被改坏：容器回到空值，页面照常渲染不崩（漏洞排查加固回归）', async ({ page }) => {
  await page.goto(APP);
  /* 模拟同源脚本/扩展写坏六键：类型不符 + notes/results 值损坏两种形态 */
  await page.evaluate(() => {
    localStorage.setItem('lingnan-favorites', '[1,{"x":1},2]');   // 容器合法、元素非字符串（上一版会崩「我的探索」）
    localStorage.setItem('lingnan-progress', '[1,2]');
    localStorage.setItem('lingnan-task-results', '5');
    localStorage.setItem('lingnan-route-completed', 'null');
    localStorage.setItem('lingnan-settings', '[1,2]');
    localStorage.setItem('lingnan-notes', JSON.stringify({ 'scene-gz-tea': null, 'route-food-street': 'bad' }));
  });
  await page.reload();
  await expect(page.locator('.home-sample h2')).toContainText('一盅两件');
  await page.goto(APP + '#me');
  await expect(page.locator('h1')).toContainText('我的探索');
  /* 非字符串收藏元素被净化剔除 + 全部记录为空：走顶层「还没有探索记录」空态而非崩页 */
  await expect(page.getByText('还没有探索记录')).toBeVisible();
  await page.goto(APP + '#scene/scene-gz-tea');
  await expect(page.locator('h1')).toContainText('一盅两件：广州早茶');
});

test('页面切换柔转下焦点与标题落在新页面 h1（VT 渲染晚一帧回归）', async ({ page }) => {
  await page.goto(APP);
  await expect(page.locator('.home-sample h2')).toContainText('一盅两件');
  await page.locator('nav a', { hasText: '文化路线' }).click();
  await expect(page.locator('h1')).toContainText('文化路线');
  expect(await page.title()).toBe('文化路线 · 岭南游纪');
  expect(await page.evaluate(() => document.activeElement && document.activeElement.tagName)).toBe('H1');
});

test('种子数据加载失败：页内提示 + 一键重试恢复', async ({ page }) => {
  await page.route('**/seed-data.json', function (route) { return route.abort(); });
  await page.goto(APP);
  await expect(page.getByText('种子数据加载失败')).toBeVisible({ timeout: 10000 });
  await page.unroute('**/seed-data.json');
  await page.locator('#seed-retry').click();
  await expect(page.locator('.home-sample h2')).toContainText('一盅两件：广州早茶');
});

test('跨标签页一致性：一页清除全部后，另一页重读状态不再复活旧进度', async ({ page }) => {
  await markDone(page, 'scene-gz-tea');
  const p2 = await page.context().newPage();
  await p2.goto('/#me');
  await expect(p2.locator('.grid.cols4').getByText('1/10')).toBeVisible();
  await page.goto(APP + '#me');
  acceptDialogs(page);
  await page.locator('#clear-all').click();
  /* storage 事件驱动另一页重读状态：无需手动刷新，统计回到 0/10 */
  await expect(p2.locator('.grid.cols4').getByText('0/10')).toBeVisible({ timeout: 10000 });
  await p2.close();
});
