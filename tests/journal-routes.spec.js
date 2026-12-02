/* 桌面手记版路线页回归（route(id, true)）：
   1) 列表：两条路线可切换，折叠目录保留两张 .itinerary，标题、主题、场景数、任务数、进度都取真实路线数据；
   2) 详情：三张 .station + 一条 .logbar，进度文案与继续 / 任务入口按真实进度计算；
   3) 详情保留收藏、笔记、任务行（含未解锁口径）、三维 slot 与 #scene/<id>/task 深链；
   4) route(id) 不传 desktop 时旧版结构原样保留，桌面版类名不外泄；
   5) 进度变化后进度条、完成横幅与任务入口同步。
   针对正式路由与可见 DOM 做验收。 */
import { test, expect } from '@playwright/test';

const APP = '/?map=svg#route';
const GZ_SCENES = ['scene-gz-qilou', 'scene-gz-xiguan', 'scene-gz-street'];

/* 直接写入本机学习记录，避免为准备进度而重复走完整交互 */
async function seed(page, entries) {
  await page.addInitScript((data) => {
    if(!location.protocol.startsWith('http'))return;
    Object.keys(data).forEach((key) => localStorage.setItem(key, JSON.stringify(data[key])));
  }, entries);
}

/* 直接访问正式 hash，桌面与手机均使用同一份生产数据。 */
async function render(page,id,desktop){
  await page.setViewportSize({width:desktop?1366:390,height:desktop?768:844});
  await page.goto('about:blank');await page.goto(APP+(id?'/'+id:'')+(id==='route-arcade-market'?'/learning':''));
  await expect(page.locator('#app h1').first()).toBeVisible();
  return page.locator('#app').innerHTML();
}
const probe=page=>page.locator('#app');

test('桌面路线列表：切换手记三站，展开目录保留两张真实数据卡', async ({ page }) => {
  await render(page, '', true);
  const section = probe(page).locator('.regions-spread.field-section[data-h5-page=route]');
  const rows = section.locator('button.field-row[aria-pressed]');
  const folio = section.locator('.regions-folio');
  await expect(rows).toHaveCount(2);
  for (const [i,title,id,scenes] of [[0,'骑楼与市井','route-arcade-market',GZ_SCENES],[1,'英歌上场前','route-yingge-before',['scene-cz-yingge-role','scene-cz-yingge-team','scene-cz-yingge-legacy']]]) {
    await expect(rows.nth(i)).toContainText(title);
    await rows.nth(i).press('Enter');
    await expect(rows.nth(i)).toHaveAttribute('aria-pressed','true');
    await expect(rows.nth(1-i)).toHaveAttribute('aria-pressed','false');
    await expect(folio.getByRole('heading',{name:title,exact:true})).toBeVisible();
    const stops = folio.locator('.field-journey a');
    await expect(stops).toHaveCount(3);
    for (const [j,sid] of scenes.entries()) await expect(stops.nth(j)).toHaveAttribute('href','#scene/'+sid);
    await expect(folio.locator('a.regions-entry')).toHaveAttribute('href','#route/'+id);
  }
  const catalog = section.locator('details.field-catalog');
  await catalog.locator('summary').click();
  await expect(catalog.locator('.itinerary')).toHaveCount(2);

  const gz = catalog.locator('.itinerary').first();
  await expect(gz).toHaveAttribute('href', '#route/route-arcade-market');
  await expect(gz).toContainText('骑楼与市井');
  await expect(gz).toContainText('特色建筑与历史遗迹');
  await expect(gz).toContainText('广州 · 广府文化');
  await expect(gz).toContainText('3 个场景');
  await expect(gz).toContainText('3 道任务');
  await expect(gz).toContainText('场景 0/3');
  await expect(gz).toContainText('任务 0/3');
  await expect(gz.locator('.stops span')).toHaveCount(3);
  await expect(gz.locator('.stops')).toContainText('骑楼柱廊');
  await expect(gz).toHaveClass(/route-card/);
  await expect(gz).toHaveAttribute('data-route-card', 'route-arcade-market');
  await expect(gz).toContainText('0%');
  await expect(gz.locator('.bar i')).toHaveAttribute('style', /width:\s*0%/);
  await expect.poll(() => gz.locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);

  const cz = catalog.locator('.itinerary').nth(1);
  await expect(cz).toHaveAttribute('href', '#route/route-yingge-before');
  await expect(cz).toContainText('英歌上场前');
  await expect(cz).toContainText('节庆与民俗');
  await expect(cz.locator('.asset-badge')).toHaveCount(1);
  await expect.poll(() => cz.locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
});

test('桌面路线详情：三张 .station 与 .logbar，进度与入口按真实进度', async ({ page }) => {
  await render(page, 'route-arcade-market', true);
  await expect(probe(page).locator('.journey .station')).toHaveCount(3);
  await expect(probe(page).locator('.station .waypoint b').first()).toHaveText('01');
  await expect(probe(page).locator('.stationcopy h2').first()).toHaveText('骑楼柱廊');
  await expect(probe(page).locator('.stationcopy p').first()).toHaveText('一条有瓦遮头的街');
  await expect(probe(page).locator('.station').first()).toHaveAttribute('href', '#scene/scene-gz-qilou');
  await expect(probe(page).locator('.logbar')).toHaveCount(1);
  await expect(probe(page).locator('.logbar')).toContainText('场景 0/3 已完成');
  await expect(probe(page).locator('.logbar')).toContainText('任务已提交 0/3');
  await expect(probe(page).locator('.logbar[data-route-progress]')).toHaveCount(1);
  await expect(probe(page).locator('.logbar b[data-route-pct]').first()).toHaveText('0%');
  await expect(probe(page).locator('.logbar progress')).toHaveAttribute('max', '6');
  await expect(probe(page).getByRole('link', { name: '开始第一站' })).toHaveAttribute('href', '#scene/scene-gz-qilou');
});

test('桌面详情保留收藏、笔记、任务行、三维 slot 与未解锁口径', async ({ page }) => {
  await render(page, 'route-arcade-market', true);
  await expect(probe(page).locator('.triphead')).toHaveCount(1);
  await expect(probe(page).locator('[data-fav="route-arcade-market"]')).toHaveAttribute('data-fav-off', '收藏路线');
  await expect(probe(page).locator('#note-text')).toHaveCount(1);
  await expect(probe(page).locator('[data-note="route-arcade-market"]')).toHaveCount(1);
  await expect(probe(page).locator('#atlas3d-route-slot')).toHaveCount(1);
  await expect(probe(page).locator('.fact', { hasText: '场景数量' })).toContainText('3 个场景');
  await expect(probe(page).locator('.fact', { hasText: '任务数量' })).toContainText('3 道任务');

  const row = probe(page).locator('[data-route-task="task-gz-1"]');
  await expect(row).toHaveAttribute('data-route-task-locked', 'true');
  await expect(row).toContainText('还差 3 个场景');
  await expect(row).toContainText('骑楼柱廊');
  await expect(row.locator('a[href="#scene/scene-gz-qilou"]')).toHaveCount(1);
  await expect(probe(page).locator('a[href$="/task"]')).toHaveCount(0);
});

test('场景完成后进度条与任务入口同步，任务行解锁为深链', async ({ page }) => {
  const progress = {};
  GZ_SCENES.forEach((id) => { progress[id] = true; });
  await seed(page, { 'lingnan-progress': progress });
  await render(page, 'route-arcade-market', true);
  await expect(probe(page).locator('.logbar')).toContainText('场景 3/3 已完成');
  await expect(probe(page).locator('.logbar b').first()).toHaveText('50%');
  await expect(probe(page).locator('[data-route-task="task-gz-1"]')).toHaveAttribute('href', '#scene/scene-gz-qilou/task');
  await expect(probe(page).getByRole('link', { name: '去作答任务 →' })).toHaveAttribute('href', '#scene/scene-gz-qilou/task');
  await expect(probe(page).getByRole('link', { name: '去完成任务' })).toHaveAttribute('href', '#scene/scene-gz-qilou/task');
});

test('全部提交后显示完成横幅，不再出现开始第一站与继续探索', async ({ page }) => {
  await seed(page, {
    'lingnan-progress': GZ_SCENES.reduce((acc, id) => (acc[id] = true, acc), {}),
    'lingnan-task-results': {
      'task-gz-1': { answer: 0, at: '2026-01-05T00:00:00.000Z' },
      'task-gz-2': { answer: 0, at: '2026-01-05T00:00:00.000Z' },
      'task-gz-3': { answer: 1, at: '2026-01-05T00:00:00.000Z' },
    },
    'lingnan-route-completed': { 'route-arcade-market': '2026-01-05T00:00:00.000Z' },
  });
  await render(page, 'route-arcade-market', true);
  await expect(probe(page).getByText('「骑楼与市井」已完成')).toBeVisible();
  await expect(probe(page).locator('.logbar b').first()).toHaveText('100%');
  await expect(probe(page).getByRole('link', { name: '开始第一站' })).toHaveCount(0);
  await expect(probe(page).getByRole('link', { name: '继续探索' })).toHaveCount(0);
  await expect(probe(page).getByRole('link', { name: '去作答任务 →' })).toHaveCount(0);
});

test('旧版保持：route(id) 不传 desktop 时仍是旧结构，桌面版类名不外泄', async ({ page }) => {
  const html = await render(page, 'route-arcade-market', false);
  await expect(probe(page).locator('.itinerary')).toHaveCount(0);
  await expect(probe(page).locator('.station')).toHaveCount(0);
  await expect(probe(page).locator('.logbar')).toHaveCount(0);
  await expect(probe(page).locator('.pair')).toHaveCount(0);
  await expect(probe(page).locator('#atlas3d-route-slot')).toHaveCount(1);
  await expect(probe(page).locator('#note-text')).toHaveCount(1);
  await expect(html).not.toContain('<script');
});

test('窄屏 H5 列表保持两条可进入的路线', async ({ page }) => {
  await render(page, '', false);
  const rows = probe(page).locator('button.field-row[aria-pressed]');
  await expect(rows).toHaveCount(2);
  for (const [i,id] of ['route-arcade-market','route-yingge-before'].entries()) {
    await rows.nth(i).click();
    await expect(probe(page).locator('.regions-folio .regions-entry')).toHaveAttribute('href','#route/'+id);
  }
});

test('文化路线入口先打开广州分组，再进入桌面续学页', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(APP);
  const entry = page.locator('.regions-folio a.regions-entry');
  await expect(entry).toHaveAttribute('href','#route/route-arcade-market');
  await entry.click();
  await expect(page).toHaveURL(/#region\/region-gz$/);
  await expect(page.getByRole('region',{name:'建筑与街巷'})).toBeVisible();
  await page.getByRole('link',{name:/骑楼与市井.*进入路线/}).click();
  await expect(page).toHaveURL(/#route\/route-arcade-market\/learning$/);
  await expect(page.locator('#app .journey .station')).toHaveCount(3);
  await expect(page.locator('#app .logbar[data-route-progress]')).toHaveCount(1);
  await expect(page.locator('#app .logbar b[data-route-pct]').first()).toHaveText('0%');
});

test('未知路线在两种模式下都给出引导页', async ({ page }) => {
  await render(page, 'no-such-route', true);
  await expect(probe(page).getByRole('heading', { name: '没有找到这个路线' })).toBeVisible();
  await render(page, 'no-such-route', false);
  await expect(probe(page).getByRole('heading', { name: '没有找到这个路线' })).toBeVisible();
});
