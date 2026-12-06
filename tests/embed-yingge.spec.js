import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const APP = '/?map=svg';
const route = '#route/route-yingge-before';
const oldLinks = 'a[href^="#yingge"], a[href*="yingge/index.html"]';

for (const hash of ['#region/region-cz', '#culture/chaoshan']) {
  test(hash + ' 不再提供旧英歌分页入口', async ({ page }) => {
    await page.goto(APP + hash);
    await expect(page.locator('#app h1')).toBeVisible();
    await expect(page.locator('#app').locator(oldLinks)).toHaveCount(0, { timeout: 1500 });
  });
}

test('旧主站英歌链接转到现行图文路线，不加载旧分页', async ({ page }) => {
  const requests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.endsWith('/yingge/index.html')) requests.push(request.url());
  });
  for (const hash of ['#yingge', '#yingge/story/ch1']) {
    await page.goto(APP + hash);
    await expect(page).toHaveURL(APP + route, { timeout: 2000 });
    await expect(page.locator('#app h1')).toContainText('英歌上场前');
    await expect(page.locator('iframe.yingge-embed-frame')).toHaveCount(0);
  }
  expect(requests).toEqual([]);
});

test('旧拓展已有记录保留为只读，不向主站同步进度', async ({ page }) => {
  const legacy = { chapters: { ch1: {}, ch2: {}, ch3: {}, ch4: {} }, updatedAt: '2026-12-06T01:00:00.000Z' };
  await page.addInitScript(data => localStorage.setItem('yingge-progress', JSON.stringify(data)), legacy);
  await page.goto(APP + '#me');
  const summary = page.locator('[data-yingge-summary]');
  await expect(summary).toContainText('已读章节 4/4');
  await expect(summary.locator(oldLinks)).toHaveCount(0, { timeout: 1500 });
  const records = await page.evaluate(() => ({
    legacy: JSON.parse(localStorage.getItem('yingge-progress')),
    marker: JSON.parse(localStorage.getItem('lingnan-progress') || '{}')['embed:yingge'],
  }));
  expect(records.legacy).toEqual(legacy);
  expect(records.marker).toBeUndefined();
});

test('手记导出仅在有历史数据时附上旧英歌摘要', async ({ page }) => {
  await page.goto(APP + '#me');
  await page.getByText('查看录音与本机数据管理', { exact: true }).click();
  const exportText = async () => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#export-journal').click(),
    ]);
    return readFile(await download.path(), 'utf8');
  };
  expect(await exportText()).not.toMatch(/英歌拓展|英歌互动拓展/);
  await page.evaluate(() => localStorage.setItem('yingge-progress', JSON.stringify({ chapters: { ch1: {} } })));
  expect(await exportText()).toMatch(/旧版英歌拓展记录[\s\S]+已读章节：1\/4/);
});

test('旧互动正页和目录只跳转到现行英歌路线', async ({ page }) => {
  for (const pathname of ['/yingge/index.html', '/yingge/']) {
    const scripts = [];
    const watch = request => { if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname); };
    page.on('request', watch);
    await page.goto(pathname + '#story/ch1');
    await expect(page).toHaveURL('/' + route, { timeout: 3500 });
    await expect(page.locator('#app h1')).toHaveText('英歌上场前');
    expect(scripts.filter(path => path.startsWith('/yingge/') || /\/assets\/yingge-/.test(path))).toEqual([]);
    page.off('request', watch);
  }
});
