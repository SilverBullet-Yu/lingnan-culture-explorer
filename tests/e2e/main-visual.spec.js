import { test, expect } from '@playwright/test';

test('笔记本图录分类和常驻栏共五个入口可达，不超出视口', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/?map=svg#route');
  const tabs = page.getByRole('navigation', { name: '图录分类' });
  await expect(tabs.getByRole('link')).toHaveCount(3);
  for (const id of ['regions', 'topics', 'route']) {
    await expect(tabs.locator('a[href="#' + id + '"]')).toBeInViewport({ ratio: 1 });
  }
  await expect(page.locator('#lh-back-map')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#lh-profile-btn')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1366);
  await tabs.getByRole('link', { name: '主题' }).click();
  await expect(page).toHaveURL(/#topics$/);
  await expect(tabs.locator('[aria-current="page"]')).toHaveText('主题');
  await expect(page.locator('#field-sheet h2')).toHaveText('建筑与街巷');
});

for (const [width, height] of [[1440, 900], [1920, 1080]]) {
  test('沉浸首页地名、图录和工具均落在首屏 ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const map = page.locator('.home-paper-map');
    await expect(map).toBeVisible({ timeout: 10000 });
    const labels = map.locator('text[data-city]');
    await expect(labels).toHaveCount(23);
    for (const selector of ['#atlas-heading', '#lh-guide', '.n-tools', '.map-stamps']) {
      await expect(page.locator(selector)).toBeInViewport({ ratio: 1 });
    }
    await expect(page.locator('#atlas-heading')).toHaveText('岭南游纪');
    const guide = page.getByRole('link', { name: '岭南图册', exact: true });
    await expect(guide).toHaveAttribute('href', '#regions');
    const icon = page.locator('link[rel="icon"]');
    const iconUrl = new URL('./assets/red-sail-book.png', page.url()).href;
    await expect(icon).toHaveJSProperty('href', iconUrl);
    await expect(guide.locator('img')).toHaveJSProperty('src', iconUrl);
    await expect(guide.locator('img')).toHaveJSProperty('naturalWidth', 64);
    for (const label of await labels.all()) await expect(label).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('图录保留路线进度，潮汕地区可进入三站图文详情', async ({ page }) => {
  await page.goto('/?map=svg#route');
  const list = page.getByRole('button', { name: /英歌上场前/ });
  await list.click();
  await expect(list).toHaveAttribute('aria-pressed', 'true');
  const sheet = page.locator('#field-sheet');
  await expect(sheet).toContainText('站点 0/3 已完成 · 任务已提交 0/3');
  await expect(sheet.locator('.regions-entry')).toHaveAttribute('href', '#route/route-yingge-before');
  await page.getByRole('link', { name: '地区', exact: true }).click();
  await page.locator('.regions-tab[href="#region/region-cz"]').click();
  await expect(page).toHaveURL(/#region\/region-cz$/);
  const region = sheet.locator('.regions-entry');
  await expect(region).toHaveAttribute('href', '#route/route-yingge-before');
  await region.click();
  await page.getByRole('link', { name: '从首站开始' }).click();
  await page.locator('.yg-stations summary').click();
  const navigator = page.locator('.navigator a[href^="#scene/"]');
  await expect(navigator).toHaveCount(3);
  for (const [i, id] of ['role', 'team', 'legacy'].entries()) {
    await expect(navigator.nth(i)).toBeVisible();
    await expect(navigator.nth(i)).toHaveAttribute('href', '#scene/scene-cz-yingge-' + id);
  }
  await expect(page.locator('.navigator').getByRole('link', { name: '查看行程' })).toHaveAttribute('href', '#route/route-yingge-before');
  await expect(page.locator('.yg-back')).toHaveAttribute('href', '#route/route-yingge-before');
});
