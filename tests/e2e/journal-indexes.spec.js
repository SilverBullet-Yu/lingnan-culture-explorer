import { test, expect } from '@playwright/test';

const section = (page, key) => page.locator('.regions-spread.field-section[data-h5-page=' + key + ']');

test('观察选题与四个开放主题指向正式内容，筹备主题深链保留空态', async ({ page }) => {
  await page.goto('/?map=svg#topics');
  const index = section(page, 'topics');
  const rows = index.locator('button.field-row[aria-pressed]');
  const sheet = index.locator('#field-sheet');
  await expect(rows).toHaveCount(3);
  for (const [i, name, id] of [
    [0, '建筑与空间', '#route/route-gz-architecture'],
    [1, '声音与协作', '#scene/scene-cz-yingge-team'],
    [2, '街区与记忆', '#route/route-gz-architecture/enning-reading'],
  ]) {
    await expect(rows.nth(i)).toContainText(name);
    await rows.nth(i).press('Enter');
    await expect(rows.nth(i)).toHaveAttribute('aria-pressed', 'true');
    await expect(index.locator('button.field-row[aria-pressed=true]')).toHaveCount(1);
    await expect(sheet.locator('a.regions-entry')).toHaveAttribute('href', id);
  }
  const picks = index.locator('.guide-picks');
  await expect(picks.locator('a')).toHaveCount(4);
  for (const [key, href] of [
    ['architecture', '#route/route-gz-architecture'], ['food', '#food-quiz'], ['craft', '#workshop'],
  ]) {
    await picks.locator('a[href="#topics/' + key + '"]').click();
    await expect(sheet.locator('a[href="' + href + '"]')).toBeVisible();
  }
  await picks.locator('a[href="#topics/folk"]').click();
  await expect(sheet.locator('a[href^="#scene/"]')).toHaveCount(3);
  for (const suffix of ['role', 'team', 'legacy']) {
    await expect(sheet.locator('a[href="#scene/scene-cz-yingge-' + suffix + '"]')).toBeVisible();
  }
  for (const key of ['nature', 'dialect', 'history']) {
    await page.goto('/?map=svg#topics/' + key);
    await expect(sheet.locator('.regions-hint')).toContainText('从左页选择建筑');
    await expect(sheet.locator('a')).toHaveCount(0);
  }
  await rows.filter({ hasText: '街区与记忆' }).click();
  await sheet.locator('a.regions-entry').click();
  await expect(page).toHaveURL(/#route\/route-gz-architecture\/enning-reading$/);
  const reading = page.getByRole('dialog', { name: '街区选读' }).locator('#enning-reading[open] > summary');
  await expect(reading).toHaveText('恩宁路街区 · 选读');
  await expect(reading).toBeFocused();
});

test('最近作答回看本站文化任务，返回时恢复原记录链接的焦点', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-team/task');
  await page.locator('#task-card [data-a="1"]').click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('已记录本次提交');
  await page.goto('/?map=svg#me');
  const recent = section(page, 'me').locator('[data-recent]');
  await expect(recent).toContainText('最近作答');
  await expect(recent).toContainText('待回顾 1');
  await expect(recent).not.toContainText('理解题');
  await recent.locator('summary').click();
  const row = recent.locator('details p').filter({ hasText: '声音与协作' });
  await expect(row).toContainText('待回顾');
  const link = row.getByRole('link', { name: /回到本站/ });
  await expect(link).toHaveAttribute('href', '#scene/scene-cz-yingge-team/task');
  await expect(page.locator('#clear-all')).toBeVisible();
  await link.click();
  await expect(page.locator('.yg-stations summary')).toContainText('第 2 站 · 共 3 站');
  await expect(page.locator('#task-card')).toBeVisible();
  await page.locator('[data-study-close]').click();
  await page.locator('.yg-back').click();
  await expect(link).toBeFocused();
});

test('空记录不虚构已学场景', async ({ page }) => {
  await page.goto('/?map=svg#me');
  const me = section(page, 'me');
  const start = me.locator('[data-start]');
  await expect(start.getByRole('heading', { name: '今天，从哪里开始？' })).toBeVisible();
  await expect(start.getByRole('link', { name: /去地图看看/ })).toHaveAttribute('href', '#home');
  const management = me.locator('details.field-record-management');
  await expect(management.locator('#takes-list')).toBeHidden();
  await management.locator(':scope > summary').click();
  await expect(management.getByRole('heading', { name: '0 / 3 个场景', exact: true })).toBeVisible();
  await expect(page.locator('.lh-global')).toContainText('站点进度 0/5');
  await expect(me.locator('[data-resume], [data-learning]')).toHaveCount(0);
  await expect(management.getByRole('link', { name: '查看路线' })).toHaveAttribute('href', '#route');
  await expect(page.locator('#takes-list')).toBeVisible();
});
