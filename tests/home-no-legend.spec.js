import { test, expect } from '@playwright/test';

test('首页不提供旧地区图例，保留地点手记与本机数据说明', async ({ page }) => {
  await page.goto('/?map=svg#home');
  const home = page.locator('.immersive-home');
  await expect(home).toBeVisible();
  await expect(home.getByRole('button', { name: '图例与地区', includeHidden: true })).toHaveCount(0);
  await expect(home.locator('#home-legend')).toHaveCount(0);
  await home.locator('.n-data>button').click();
  await home.locator('.n-ack').click();
  await expect(home.locator('.n-data>button')).toBeFocused();
  await home.getByRole('button', { name: '普宁 · 英歌', exact: true }).press('Enter');
  await expect(home.locator('.n-note h2')).toHaveText('潮汕文化路线');
});
