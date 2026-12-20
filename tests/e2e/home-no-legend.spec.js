import { test, expect } from '@playwright/test';

test('首页不提供旧地区图例，保留本机数据说明和通往地点手记的纸签', async ({ page }) => {
  await page.goto('/?map=svg#home');
  const home = page.locator('.immersive-home');
  await expect(home).toBeVisible();
  await expect(home.getByRole('button', { name: '图例与地区', includeHidden: true })).toHaveCount(0);
  await expect(home.locator('#home-legend')).toHaveCount(0);
  await home.locator('.n-data>button').click();
  await home.locator('.n-ack').click();
  await expect(home.locator('.n-data>button')).toBeFocused();
  await expect(home.locator('#home-location-note, [aria-controls="home-location-note"]')).toHaveCount(0);
  await home.getByRole('button', { name: '普宁 · 英歌', exact: true }).press('Enter');
  await expect(page).toHaveURL(/#explore\/chaoshan$/);
  await page.getByRole('button', { name: '地点手记' }).press('Enter');
  await expect(page.locator('#gz-book h2')).toContainText('潮汕· 普宁');
});
