import { test, expect } from '@playwright/test';

const APP = '/?map=svg#route';
const CZ_SCENES = ['scene-cz-yingge-role', 'scene-cz-yingge-team', 'scene-cz-yingge-legacy'];

/* 在不同电脑窗口直接访问正式路线，使用同一份生产数据。 */
async function render(page, id, width = 1366) {
  await page.setViewportSize({ width, height: Math.round(width * 9 / 16) });
  await page.goto('about:blank'); await page.goto(APP + (id ? '/' + id : ''));
  await expect(page.locator('#app h1').first()).toBeVisible();
  return page.locator('#app').innerHTML();
}
const probe = page => page.locator('#app');

async function openNotes(page) {
  await page.getByRole('button', { name: '学习手记' }).click();
  const dialog = page.getByRole('dialog', { name: '英歌上场前 · 学习手记' });
  await expect(dialog).toBeVisible();
  return dialog;
}

test('图录切换两地行程，站序、任务和进度与实景行程一致', async ({ page }) => {
  await render(page, '');
  const section = probe(page).locator('.regions-spread.field-section[data-h5-page=route]');
  const rows = section.locator('button.field-row[aria-pressed]');
  const folio = section.locator('.regions-folio');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText('建筑与街巷');
  await expect(folio.locator('a.regions-entry')).toHaveAttribute('href', '#route/route-gz-architecture');
  const folk = rows.filter({ hasText: '英歌上场前' });
  await expect(folk).toContainText('英歌上场前');
  await folk.press('Enter');
  await expect(folk).toHaveAttribute('aria-pressed', 'true');
  await expect(section.locator('button.field-row[aria-pressed="true"]')).toHaveCount(1);
  await expect(folio.getByRole('heading', { name: '英歌上场前', exact: true })).toBeVisible();
  const stops = folio.locator('.field-journey a');
  await expect(stops).toHaveCount(CZ_SCENES.length);
  for (const [i, id] of CZ_SCENES.entries()) await expect(stops.nth(i)).toHaveAttribute('href', '#scene/' + id);
  await expect(folio.locator('a.regions-entry')).toHaveAttribute('href', '#route/route-yingge-before');

  await expect(folk).toContainText('3 站图文 · 3 道任务');
  await expect(folio.locator('.regions-note-head')).toContainText('普宁 · 3 站图文');
  await expect(folio.locator('.regions-hint')).toContainText('站点 0/3 已完成 · 任务已提交 0/3');
  await expect(stops.locator('b')).toHaveText(['角色与装备', '声音与协作', '排练与传承']);
  await expect.poll(() => folio.locator('img.field-sketch').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await folio.locator('a.regions-entry').click();
  await expect(page.locator('.trip-bar a')).toHaveAttribute('href', '#route');
  const dialog = await openNotes(page);
  await expect(dialog.locator('[data-route-progress]')).toHaveText('站点 0/3 已完成 · 任务已提交 0/3');
  await expect(dialog.locator('[data-route-pct]')).toHaveText('0%');
  await dialog.locator('.trip-meta summary').click();
  await expect(dialog.locator('.gz-facts')).toContainText('节庆与民俗');
  await expect(dialog.locator('.gz-facts')).toContainText('潮汕 · 潮汕文化');
  await expect(dialog.locator('.trip-meta .asset-badge')).toHaveCount(0);
});

test('路线详情：实景行程，站卡、顺序条、成果区与信息笔记齐备', async ({ page }) => {
  await render(page, 'route-yingge-before');
  await expect(probe(page).locator('.trip-page.gz-paper')).toHaveCount(1);
  await expect(probe(page).locator('.trip-main h1')).toHaveText('英歌上场前');
  await expect(probe(page).locator('.trip-bar')).toContainText('潮汕');

  const tiles = probe(page).locator('.gz-stops .gz-tile');
  await expect(tiles).toHaveCount(3);
  await expect(tiles.locator('.trip-thumb i')).toHaveText(['01', '02', '03']);
  await expect(tiles.locator('.trip-title')).toHaveText(['角色与装备', '声音与协作', '排练与传承']);
  await expect(tiles.first().locator('.trip-state')).toHaveText('实拍 · 文化任务');
  await expect(tiles.first().locator('small')).toHaveText('看脸谱与双槌');
  for (const [i, id] of CZ_SCENES.entries()) {
    await expect(tiles.nth(i).locator('a.gz-action')).toHaveAttribute('href', '#scene/' + id);
  }

  await expect(probe(page).locator('.trip-start[data-route-next]')).toHaveAttribute('href', '#scene/scene-cz-yingge-role');
  const notes = await openNotes(page);
  await notes.locator('.trip-meta summary').click();
  await expect(notes.locator('.gz-sequence [data-route-progress]')).toContainText('站点 0/3 已完成');
  await expect(probe(page).locator('.gz-sequence [data-route-progress]')).toContainText('任务已提交 0/3');
  await expect(probe(page).locator('.gz-sequence [data-route-pct]')).toHaveText('0%');
  await expect(probe(page).locator('.gz-outcome')).toHaveCount(1);
  await expect(probe(page).locator('.gz-outcome h2')).toHaveText('路线成果');
  await expect(probe(page).locator('.gz-info .gz-facts')).toHaveCount(1);
  await expect(probe(page).locator('.gz-note #note-text')).toHaveCount(1);
});

test('详情保留收藏、笔记、任务行、三维地图容器和直接作答入口', async ({ page }) => {
  await render(page, 'route-yingge-before');
  const notes = await openNotes(page);
  await notes.locator('.trip-meta summary').click();
  await expect(probe(page).locator('[data-fav="route-yingge-before"]')).toHaveAttribute('data-fav-off', '收藏路线');
  await expect(probe(page).locator('#note-text')).toHaveCount(1);
  await expect(probe(page).locator('[data-note="route-yingge-before"]')).toHaveCount(1);
  await expect(probe(page).locator('#atlas3d-route-slot')).toHaveCount(1);
  await expect(probe(page).locator('.fact', { hasText: '站点数量' })).toContainText('3 个站点');
  await expect(probe(page).locator('.fact', { hasText: '任务数量' })).toContainText('3 道任务');

  for (const [i, id] of CZ_SCENES.entries()) {
    const row = notes.locator('[data-route-task="task-cz-' + (i + 1) + '"]');
    await expect(row).toHaveAttribute('href', '#scene/' + id + '/task');
    await expect(row).toContainText('未提交');
  }
  await expect(notes.locator('a[data-route-task]')).toHaveCount(3);
  const first = notes.locator('a[data-route-task]').first();
  await expect(first).toContainText('角色与装备');
  await first.click();
  await expect(page.locator('#task-card')).toBeFocused();
});

async function submitTask(page, id) {
  await page.goto('/?map=svg#scene/' + id + '/task');
  await page.locator('#task-card [data-a="0"]').click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('已记录本次提交');
}

test('提交一站后，路线同步完成进度并引导至下一站', async ({ page }) => {
  await submitTask(page, CZ_SCENES[0]);
  await render(page, 'route-yingge-before');
  await expect(page.locator('[data-trip-count]')).toHaveText('1 / 3');
  await expect(page.locator('[data-route-next]')).toHaveAttribute('href', '#scene/' + CZ_SCENES[1]);
  const notes = await openNotes(page);
  await expect(notes.locator('[data-route-progress]')).toHaveText('站点 1/3 已完成 · 任务已提交 1/3');
  await expect(notes.locator('[data-route-pct]')).toHaveText('33%');
  const rows = notes.locator('a[data-route-task]');
  await expect(rows.nth(0)).toContainText('已提交');
  await expect(rows.nth(1)).toContainText('未提交');
  await expect(rows.nth(2)).toContainText('未提交');
});

test('三站全部提交后显示完成横幅及探索成果入口', async ({ page }) => {
  for (const id of CZ_SCENES) await submitTask(page, id);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-route-completed')));
  expect(record['route-yingge-before']).toBeTruthy();
  await render(page, 'route-yingge-before');
  await expect(page.locator('[data-trip-count]')).toHaveText('3 / 3');
  await expect(page.locator('[data-route-next]')).toHaveAttribute('href', '#me');
  await expect(page.locator('[data-route-next]')).toHaveText('查看探索成果');
  await openNotes(page);
  await expect(probe(page).getByText('「英歌上场前」已完成')).toBeVisible();
  await expect(probe(page).locator('.gz-banner')).toHaveCount(1);
  await expect(probe(page).locator('.gz-sequence [data-route-pct]')).toHaveText('100%');
  await expect(probe(page).getByRole('link', { name: '从首站开始' })).toHaveCount(0);
  await expect(probe(page).getByRole('link', { name: '继续探索' })).toHaveCount(0);
});

test('全高清窗口显示实景行程，旧手记类名不外泄', async ({ page }) => {
  const html = await render(page, 'route-yingge-before', 1920);
  await expect(probe(page).locator('.trip-page.gz-paper')).toHaveCount(1);
  await expect(probe(page).locator('.gz-stops .gz-tile')).toHaveCount(3);
  await expect(page.locator('.trip-start')).toBeInViewport();
  await openNotes(page);
  await expect(page.locator('#note-text')).toBeVisible();
  await expect(probe(page).locator('.jdesk')).toHaveCount(0);
  await expect(probe(page).locator('.station')).toHaveCount(0);
  await expect(probe(page).locator('.logbar')).toHaveCount(0);
  await expect(probe(page).locator('.journey')).toHaveCount(0);
  await expect(probe(page).locator('.triphead')).toHaveCount(0);
  await expect(probe(page).locator('#atlas3d-route-slot')).toHaveCount(1);
  await expect(probe(page).locator('#note-text')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1920);
  await expect(html).not.toContain('<script');
});

test('广州行程与潮汕共用站卡、成果和进度，建筑小结独立于任务', async ({ page }) => {
  await render(page, 'route-gz-architecture');
  await expect(probe(page).locator('.trip-page.gz-paper')).toHaveCount(1);
  await expect(probe(page).locator('.trip-main')).toHaveCount(1);
  await page.locator('[data-trip-open="compare"]').click();
  await expect(page.locator('#gz-compare-text')).toBeFocused();
  await page.locator('[data-trip-sheet="compare"] .trip-meta summary').click();
  await expect(probe(page).locator('.gz-sequence')).toHaveCount(1);
  await expect(probe(page).locator('.gz-stops .gz-tile')).toHaveCount(2);
  await expect(probe(page).locator('.gz-outcome')).toHaveCount(1);
  await expect(probe(page).locator('.gz-info .gz-facts')).toHaveCount(1);
  await expect(probe(page).locator('.gz-note')).toHaveCount(1);
  await expect(probe(page).locator('.gz-info .gz-facts')).not.toContainText(/待定|0 道任务/);
  await expect(probe(page).locator('[data-route-task]')).toHaveCount(0);
  await expect(probe(page).locator('.trip-pair [data-stop-kicker]').first()).toContainText('01 ／ 街道空间');
});

test('桌面图录保留建筑与唯一图文路线入口', async ({ page }) => {
  await render(page, '', 1920);
  const rows = probe(page).locator('button.field-row[aria-pressed]');
  await expect(rows).toHaveCount(2);
  for (const [title, id] of [['建筑与街巷', 'route-gz-architecture'], ['英歌上场前', 'route-yingge-before']]) {
    await rows.filter({ hasText: title }).click();
    await expect(probe(page).locator('.regions-folio .regions-entry')).toHaveAttribute('href', '#route/' + id);
  }
});

test('未知路线在两档电脑窗口下都给出引导页', async ({ page }) => {
  await render(page, 'no-such-route');
  await expect(probe(page).getByRole('heading', { name: '没有找到这个路线' })).toBeVisible();
  await render(page, 'no-such-route', 1920);
  await expect(probe(page).getByRole('heading', { name: '没有找到这个路线' })).toBeVisible();
});
