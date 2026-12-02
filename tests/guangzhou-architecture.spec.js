import { test, expect } from '@playwright/test';

const viewerPath = /\/architecture\/chen-clan-entrance-hall\/index\.html$/;
const buildingHash = '#building/chen-clan-entrance-hall';
const arcadeBuildingHash = '#building/arcade-typical';
const pageUrl = hash => '?map=svg' + hash;
const progress = page => page.evaluate(() => Object.fromEntries(Object.keys(localStorage)
  .filter(key => key.startsWith('lingnan-')).sort().map(key => [key, localStorage.getItem(key)])));

test('广州分类承接两个案例，3D 可拆解并返回，不改记录', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  const requests = [];
  page.on('request', request => { if (viewerPath.test(request.url())) requests.push(request.url()); });
  await page.goto(pageUrl('#regions'));
  const journal = page.locator('#regions-journal');
  const guangzhou = journal.getByRole('link', { name: /进入广州/ });
  await expect(guangzhou).toHaveAttribute('href', '#region/region-gz');
  await guangzhou.press('Enter');
  const category = page.getByRole('region', { name: '建筑与街巷' });
  const photo = category.getByRole('button', { name: '观察骑楼柱廊' });
  const entry = category.getByRole('link', { name: '观察陈家祠正门厅 · 3D' });
  await expect(entry).toHaveAttribute('href', buildingHash);
  expect(requests).toHaveLength(0);
  await photo.press('Enter');
  await expect(page.getByRole('dialog', { name: '骑楼柱廊' }).getByRole('img')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(photo).toBeFocused();
  const before = await progress(page);
  await entry.press('Enter');
  await expect(page.getByRole('heading', { name: '陈家祠正门厅', exact: true })).toBeFocused();
  const frame = page.frameLocator('iframe[title="陈家祠正门厅三维模型"]');
  const slider = frame.getByRole('slider', { name: '拆解结构' });
  await expect(slider).toBeEnabled({ timeout: 15000 });
  expect(requests).toHaveLength(1);
  await slider.press('End');
  await expect(frame.locator('#status')).toContainText('不代表施工顺序');
  await slider.press('Home');
  await expect(frame.locator('#status')).toContainText('完整外观');
  await page.getByText('查看观察线索', { exact: true }).click();
  await expect(page.getByText('屋面与山墙不是同一个构件', { exact: false })).toBeVisible();
  await page.getByRole('link', { name: /返回广州地区详情/ }).press('Enter');
  await expect(entry).toBeFocused();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(await progress(page)).toEqual(before);
  await page.getByRole('link', { name: /骑楼与市井/ }).first().click();
  await expect(page).toHaveURL(/#route\/route-arcade-market\/learning$/);
});

test('广州分类新增恩宁路典型骑楼程序化 3D 观察入口', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto(pageUrl('#region/region-gz'));
  const category = page.getByRole('region', { name: '建筑与街巷' });
  const entry = category.getByRole('link', { name: '观察恩宁路典型骑楼 · 3D' });
  await expect(entry).toHaveAttribute('href', arcadeBuildingHash);
  await entry.click();
  await expect(page).toHaveURL(/#building\/arcade-typical$/);
  await expect(page.getByRole('heading', { name: '恩宁路典型骑楼', exact: true })).toBeFocused();
  const frame = page.frameLocator('iframe[title="恩宁路典型骑楼三维模型"]');
  await expect(frame.getByRole('slider', { name: '拆解结构' })).toBeEnabled({ timeout: 15000 });
  await expect(frame.locator('.badge')).toContainText('程序化教学示意');
  await page.getByRole('link', { name: /返回广州地区详情/ }).click();
  await expect(page).toHaveURL(/#region\/region-gz$/);
  await expect(category.getByRole('link', { name: '观察恩宁路典型骑楼 · 3D' })).toBeVisible();
});


test('骑楼静态页不残留模板注入标记', async ({ request }) => {
  const response = await request.get('/architecture/arcade-typical/index.html');
  expect(response.ok()).toBeTruthy();
  expect((await response.text()).includes('__ARCADE_VIEWER__')).toBe(false);
});

test('骑楼窄屏提示与单张示意图一致', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(pageUrl(arcadeBuildingHash));
  await expect(page.getByRole('img', { name: '骑楼空间示意' })).toBeVisible();
  await expect(page.locator('[data-gz-figures] figure')).toHaveCount(1);
  await expect(page.locator('[data-gz-stage] iframe')).toHaveCount(0);
  await expect(page.locator('[data-gz-status]')).toHaveText('窄屏使用图文观察；请参照下方示意图。');
});

test('旧骑楼详情链接打开新分组且不增加一次后退', async ({ page }) => {
  await page.goto(pageUrl('#route'));
  await expect(page.getByRole('heading', { name: '文化路线', exact: true })).toBeVisible();
  await page.locator('a[href="#route/route-arcade-market"]').first().evaluate(link => link.click());
  await expect(page).toHaveURL(/\?map=svg#region\/region-gz$/);
  await expect(page.getByRole('region', { name: '建筑与街巷' })).toBeVisible();
  await expect(page.locator('[data-route-progress]')).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/#route$/);
  await page.goto(pageUrl('#route/route-arcade-market'));
  await expect(page.getByRole('region', { name: '建筑与街巷' })).toBeVisible();
  await expect(page).toHaveURL(/\?map=svg#region\/region-gz$/);
});

test('由新分组续学时仍能打开原三站、任务和路线笔记', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lingnan-notes', JSON.stringify({ 'route-arcade-market': {text:'保留的骑楼笔记',at:'2026-01-05T00:00:00Z'} }));
  });
  await page.goto(pageUrl('#region/region-gz'));
  await page.getByRole('link', { name: /骑楼与市井/ }).first().click();
  await expect(page).toHaveURL(/#route\/route-arcade-market\/learning$/);
  await expect(page.getByRole('heading', { name: '骑楼与市井', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: '路线笔记' })).toHaveValue('保留的骑楼笔记');
  await expect(page.locator('[data-route-task]')).toHaveCount(3);
  const scene = page.locator('.station[href="#scene/scene-gz-qilou"]');
  await expect(page.locator('.station')).toHaveCount(3);
  await scene.click();
  await page.locator('.endcap').getByRole('link', { name: /返回骑楼与市井行程/ }).click();
  await expect(page).toHaveURL(/#route\/route-arcade-market\/learning$/);
  await page.getByRole('link', { name: /返回建筑与街巷/ }).click();
  await expect(page.getByRole('region', { name: '建筑与街巷' })).toBeVisible();
});

test('窄屏直达默认图文，可刷新和返回', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(pageUrl(buildingHash));
  await expect(page.getByRole('heading', { name: '陈家祠正门厅', exact: true })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  for (const name of ['正门厅完整态', '正门厅拆解态']) {
    const image = page.getByRole('img', { name, exact: true });
    await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.reload();
  await page.getByRole('link', { name: /返回广州地区详情/ }).click();
  await expect(page).toHaveURL(/#region\/region-gz$/);
});

test('3D 不可用时回退到同一观察任务', async ({ page }) => {
  await page.route('**/architecture/chen-clan-entrance-hall/index.html', route => route.fulfill({
    contentType: 'text/html; charset=utf-8', body: '<p id="loading">无法加载 3D 建筑。</p>',
  }));
  await page.goto(pageUrl(buildingHash));
  await expect(page.getByRole('status').filter({ hasText: '已切换到图文观察' })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByRole('img', { name: '正门厅拆解态' })).toBeVisible();
  await page.getByText('查看观察线索', { exact: true }).press('Enter');
  await expect(page.getByText('屋面与山墙不是同一个构件', { exact: false })).toBeVisible();
});

test('无效建筑回退到地区索引，潮汕不出现广州分类', async ({ page }) => {
  await page.goto(pageUrl('#building/not-found'));
  await expect(page.getByRole('heading', { name: '没有找到这个建筑' })).toBeVisible();
  await page.getByRole('link', { name: /返回地区索引/ }).click();
  await expect(page).toHaveURL(/#regions$/);
  await page.goto(pageUrl('#region/region-cz'));
  await expect(page.getByRole('link', { name: /进入英歌上场前/ })).toBeVisible();
  await expect(page.getByRole('region', { name: '建筑与街巷' })).toHaveCount(0);
});
