/* 桌面手记版路线页回归（route(id, true)）：
   1) 列表：建筑与民俗入口可切换，折叠目录保留一张图文 .itinerary，标题、主题、场景数、任务数、进度都取真实路线数据；
   2) 图文详情：三张 .station + 一条 .logbar，进度文案与继续 / 任务入口按真实进度计算；
   3) 详情保留收藏、笔记、任务行（含未解锁口径）、三维 slot 与 #scene/<id>/task 深链；
   4) route(id) 不传 desktop 时旧版结构原样保留，桌面版类名不外泄；
   5) 进度变化后进度条、完成横幅与任务入口同步。
   针对正式路由与可见 DOM 做验收。 */
import { test, expect } from '@playwright/test';

const APP = '/?map=svg#route';
const CZ_SCENES = ['scene-cz-yingge-role', 'scene-cz-yingge-team', 'scene-cz-yingge-legacy'];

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
  await page.goto('about:blank');await page.goto(APP+(id?'/'+id:''));
  await expect(page.locator('#app h1').first()).toBeVisible();
  return page.locator('#app').innerHTML();
}
const probe=page=>page.locator('#app');

test('桌面路线列表：切换图文手记，展开目录保留潮汕真实数据卡', async ({ page }) => {
  await render(page, '', true);
  const section = probe(page).locator('.regions-spread.field-section[data-h5-page=route]');
  const rows = section.locator('button.field-row[aria-pressed]');
  const folio = section.locator('.regions-folio');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText('建筑与街巷');
  await expect(folio.locator('a.regions-entry')).toHaveAttribute('href', '#route/route-gz-architecture');
  const folk = rows.nth(1);
  await expect(folk).toContainText('英歌上场前');
  await folk.press('Enter');
  await expect(folk).toHaveAttribute('aria-pressed','true');
  await expect(section.locator('button.field-row[aria-pressed="true"]')).toHaveCount(1);
  await expect(folio.getByRole('heading',{name:'英歌上场前',exact:true})).toBeVisible();
  const stops = folio.locator('.field-journey a');
  await expect(stops).toHaveCount(CZ_SCENES.length);
  for (const [i,id] of CZ_SCENES.entries()) await expect(stops.nth(i)).toHaveAttribute('href','#scene/'+id);
  await expect(folio.locator('a.regions-entry')).toHaveAttribute('href','#route/route-yingge-before');

  const catalog = section.locator('details.field-catalog');
  await catalog.locator('summary').click();
  const cz = catalog.locator('.itinerary');
  await expect(cz).toHaveCount(1);
  await expect(cz).toHaveAttribute('href', '#route/route-yingge-before');
  for (const text of ['英歌上场前','节庆与民俗','潮汕 · 潮汕文化','3 个场景','3 道任务','场景 0/3','任务 0/3','0%']) {
    await expect(cz).toContainText(text);
  }
  await expect(cz.locator('.stops span')).toHaveCount(3);
  for (const title of ['角色与装备','声音与协作','排练与传承']) await expect(cz.locator('.stops')).toContainText(title);
  await expect(cz).toHaveClass(/route-card/);
  await expect(cz).toHaveAttribute('data-route-card', 'route-yingge-before');
  await expect(cz.locator('.bar i')).toHaveAttribute('style', /width:\s*0%/);
  await expect(cz.locator('.asset-badge')).toHaveCount(1);
  await expect.poll(() => cz.locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
});

test('桌面路线详情：三张 .station 与 .logbar，进度与入口按真实进度', async ({ page }) => {
  await render(page, 'route-yingge-before', true);
  await expect(probe(page).locator('.journey .station')).toHaveCount(3);
  await expect(probe(page).locator('.station .waypoint b').first()).toHaveText('01');
  await expect(probe(page).locator('.stationcopy h2').first()).toHaveText('角色与装备');
  await expect(probe(page).locator('.stationcopy p').first()).toHaveText('脸谱和英歌槌');
  for (const [i,id] of CZ_SCENES.entries()) await expect(probe(page).locator('.station').nth(i)).toHaveAttribute('href', '#scene/' + id);
  await expect(probe(page).locator('.logbar')).toHaveCount(1);
  await expect(probe(page).locator('.logbar')).toContainText('场景 0/3 已完成');
  await expect(probe(page).locator('.logbar')).toContainText('任务已提交 0/3');
  await expect(probe(page).locator('.logbar[data-route-progress]')).toHaveCount(1);
  await expect(probe(page).locator('.logbar b[data-route-pct]').first()).toHaveText('0%');
  await expect(probe(page).locator('.logbar progress')).toHaveAttribute('max', '6');
  await expect(probe(page).getByRole('link', { name: '开始第一站' })).toHaveAttribute('href', '#scene/scene-cz-yingge-role');
});

test('桌面详情保留收藏、笔记、任务行、三维 slot 与未解锁口径', async ({ page }) => {
  await render(page, 'route-yingge-before', true);
  await expect(probe(page).locator('.triphead')).toHaveCount(1);
  await expect(probe(page).locator('[data-fav="route-yingge-before"]')).toHaveAttribute('data-fav-off', '收藏路线');
  await expect(probe(page).locator('#note-text')).toHaveCount(1);
  await expect(probe(page).locator('[data-note="route-yingge-before"]')).toHaveCount(1);
  await expect(probe(page).locator('#atlas3d-route-slot')).toHaveCount(1);
  await expect(probe(page).locator('.fact', { hasText: '场景数量' })).toContainText('3 个场景');
  await expect(probe(page).locator('.fact', { hasText: '任务数量' })).toContainText('3 道任务');

  const row = probe(page).locator('[data-route-task="task-cz-1"]');
  await expect(row).toHaveAttribute('data-route-task-locked', 'true');
  await expect(row).toContainText('提交本站理解题后可作答');
  await expect(row).toContainText('角色与装备');
  await expect(row.locator('a[href="#scene/scene-cz-yingge-role"]')).toHaveCount(1);
  await expect(probe(page).locator('a[href$="/task"]')).toHaveCount(0);
});

test('场景完成后进度条与任务入口同步，任务行解锁为深链', async ({ page }) => {
  const progress = {};
  CZ_SCENES.forEach((id) => { progress[id] = true; });
  await seed(page, { 'lingnan-progress': progress });
  await render(page, 'route-yingge-before', true);
  await expect(probe(page).locator('.logbar')).toContainText('场景 3/3 已完成');
  await expect(probe(page).locator('.logbar b').first()).toHaveText('50%');
  for (const [i,id] of CZ_SCENES.entries()) await expect(probe(page).locator('[data-route-task="task-cz-' + (i + 1) + '"]')).toHaveAttribute('href', '#scene/' + id + '/task');
  await expect(probe(page).getByRole('link', { name: '去作答任务 →' })).toHaveAttribute('href', '#scene/scene-cz-yingge-role/task');
  await expect(probe(page).getByRole('link', { name: '补交文化任务', exact: true })).toHaveAttribute('href', '#scene/scene-cz-yingge-role/task');
});

test('全部提交后显示完成横幅，不再出现开始第一站与继续探索', async ({ page }) => {
  await seed(page, {
    'lingnan-progress': CZ_SCENES.reduce((acc, id) => (acc[id] = true, acc), {}),
    'lingnan-task-results': {
      'task-cz-1': { answer: 0, at: '2026-01-05T00:00:00.000Z' },
      'task-cz-2': { answer: 0, at: '2026-01-05T00:00:00.000Z' },
      'task-cz-3': { answer: 0, at: '2026-01-05T00:00:00.000Z' },
    },
    'lingnan-route-completed': { 'route-yingge-before': '2026-01-05T00:00:00.000Z' },
  });
  await render(page, 'route-yingge-before', true);
  await expect(probe(page).getByText('「英歌上场前」已完成')).toBeVisible();
  await expect(probe(page).locator('.logbar b').first()).toHaveText('100%');
  await expect(probe(page).getByRole('link', { name: '开始第一站' })).toHaveCount(0);
  await expect(probe(page).getByRole('link', { name: '继续探索' })).toHaveCount(0);
  await expect(probe(page).getByRole('link', { name: '去作答任务 →' })).toHaveCount(0);
});

test('旧版保持：route(id) 不传 desktop 时仍是旧结构，桌面版类名不外泄', async ({ page }) => {
  const html = await render(page, 'route-yingge-before', false);
  await expect(probe(page).locator('.itinerary')).toHaveCount(0);
  await expect(probe(page).locator('.station')).toHaveCount(0);
  await expect(probe(page).locator('.logbar')).toHaveCount(0);
  await expect(probe(page).locator('.pair')).toHaveCount(0);
  await expect(probe(page).locator('#atlas3d-route-slot')).toHaveCount(1);
  await expect(probe(page).locator('#note-text')).toHaveCount(1);
  await expect(html).not.toContain('<script');
});

test('窄屏 H5 列表保留建筑与唯一图文路线入口', async ({ page }) => {
  await render(page, '', false);
  const rows = probe(page).locator('button.field-row[aria-pressed]');
  await expect(rows).toHaveCount(2);
  for (const [i,id] of ['route-gz-architecture','route-yingge-before'].entries()) {
    await rows.nth(i).click();
    await expect(probe(page).locator('.regions-folio .regions-entry')).toHaveAttribute('href','#route/'+id);
  }
});

test('未知路线在两种模式下都给出引导页', async ({ page }) => {
  await render(page, 'no-such-route', true);
  await expect(probe(page).getByRole('heading', { name: '没有找到这个路线' })).toBeVisible();
  await render(page, 'no-such-route', false);
  await expect(probe(page).getByRole('heading', { name: '没有找到这个路线' })).toBeVisible();
});
