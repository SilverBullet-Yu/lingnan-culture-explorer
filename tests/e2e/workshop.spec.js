/* 墩头蓝织染工坊接入：路由内嵌独立页面、外壳豁免、返回链接与「我的探索」记录区。 */
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const FRAME = 'iframe[title="墩头蓝织染工坊"]';

test('工坊路由内嵌独立页面，隐藏常驻探索栏且不加载三维层', async ({ page }) => {
  const threeRequests = [];
  page.on('request', request => { if (/\/assets\/three-/.test(request.url())) threeRequests.push(request.url()); });
  /* 固定后端不可用：工坊页按设计显示「暂未连接」，不弹开场层，页面结构照常渲染 */
  await page.route('**/api/workshop', route => route.abort());
  await page.goto('/#workshop');
  await expect(page.locator('body')).toHaveClass(/is-workshop/);
  await expect(page.locator(FRAME)).toBeVisible();
  const frame = page.frameLocator(FRAME);
  await expect(frame.locator('#workshop-title')).toBeVisible();
  await expect(frame.locator('#action-hint')).toContainText('工作坊暂未连接');
  await expect(page.locator('#lingnan-hud-root')).toBeHidden();
  await expect(page.locator('.atlas3d-host')).toHaveCount(0);
  expect(threeRequests).toEqual([]);
  await expect(frame.locator('a.back-to-site')).toHaveAttribute('target', '_top');
  await expect(frame.locator('a.back-to-site')).toHaveAttribute('href', '../#route');
});

test('工坊页内返回链接让顶层窗口回到文化路线', async ({ page }) => {
  await page.route('**/api/workshop', route => route.abort());
  await page.goto('/#workshop');
  await page.frameLocator(FRAME).locator('a.back-to-site').click();
  await expect(page).toHaveURL(/#route$/);
  await expect(page.locator('[data-h5-page="route"]')).toBeVisible();
});

test('我的探索显示工坊作品数据', async ({ page }) => {
  await page.route('**/api/workshop', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      revision: 3,
      rows: ['indigo', 'cotton', 'indigo'],
      dips: 2,
      dyeDepth: 0.42,
      motifs: [{ id: 'layer-1', motif: 'basic-1' }],
      hung: true,
      settings: { rowCount: 12, maxDips: 3 },
    }),
  }));
  await page.goto('/#me');
  const card = page.locator('#workshop-record');
  await expect(card).toContainText('已织 3 / 12 行');
  await expect(card).toContainText('浸染 2 / 3 次');
  await expect(card).toContainText('色深 42%');
  await expect(card).toContainText('纹样 1 个');
  await expect(card).toContainText('已晾挂');
});

test('工坊读取失败时给出实义文案', async ({ page }) => {
  await page.route('**/api/workshop', route => route.abort());
  await page.goto('/#me');
  await expect(page.locator('#workshop-record')).toContainText('工坊作品读取失败');
});

test('导出在工坊读取失败时写明失败，不静默省略', async ({ page }) => {
  await page.route('**/api/workshop', route => route.abort());
  await page.addInitScript(() => localStorage.setItem('lingnan-food-quiz-highscore', '120'));
  await page.goto('/#me');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export-journal').click(),
  ]);
  const markdown = await readFile(await download.path(), 'utf8');
  expect(markdown).toContain('## 美食合成猜菜');
  expect(markdown).toContain('## 墩头蓝织染工坊');
  expect(markdown).toContain('工坊记录读取失败');
});

test('清除全部时工坊重置失败会明确告知', async ({ page }) => {
  await page.route('**/api/workshop', route => route.abort());
  const dialogs = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });
  await page.addInitScript(() => localStorage.setItem('lingnan-food-quiz-highscore', '120'));
  await page.goto('/#me');
  await page.locator('#clear-all').click();
  await expect.poll(() => dialogs.length, { timeout: 10000 }).toBeGreaterThanOrEqual(2);
  expect(dialogs[0]).toContain('墩头蓝工坊的作品');
  expect(dialogs[1]).toContain('墩头蓝工坊的作品未能清除');
});
