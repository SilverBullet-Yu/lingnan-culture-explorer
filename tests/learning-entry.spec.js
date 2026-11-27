import { test, expect } from '@playwright/test';

test('从文化地图进入学习主线，完成三关后可回看并返回首页', async ({ page }) => {
  await page.goto('/?map=svg');
  await expect(page.locator('.immersive-home')).toBeVisible();
  await page.getByRole('link', {name:'进入学习主线'}).click({timeout:5000});
  await expect(page.locator('#map.active')).toBeVisible();
  for (const image of await page.locator('#game img').all()) {
    await expect.poll(() => image.evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  }
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('#enter').click();
  await expect(page.locator('#observe-next')).toBeDisabled();
  await page.locator('#hotspot').click();
  await page.locator('#observe-next').click();
  await page.locator('[data-answer=wrong]').click();
  await page.locator('#explain-submit').click();
  await expect(page.locator('#stage2.active .feedback.bad')).toBeVisible();
  await page.locator('[data-answer=right]').click();
  await page.locator('#explain-submit').click();
  await page.locator('#explain-submit').click();
  await page.locator('#market-hotspot').click();
  await page.locator('#transfer-next').click();
  await page.locator('[data-transfer=wrong]').click();
  await page.locator('#transfer-submit').click();
  await expect(page.locator('#finish')).toBeDisabled();
  await page.locator('[data-transfer=right]').click();
  await page.locator('#transfer-submit').click();
  await page.locator('#market-hotspot').click();
  await expect(page.locator('#transfer-feedback')).toContainText('迁移成功');
  await page.locator('#finish').click();
  await expect(page.locator('#complete.active')).toBeVisible();
  await page.locator('#back').click();
  await page.locator('#gz').click();
  await expect(page.locator('#complete.active')).toBeVisible();
  await expect(page.locator('#xp')).toHaveText('30');
  await expect(page.locator('#coins')).toHaveText('150');
  await page.getByRole('link', {name:'返回文化地图'}).click();
  await expect(page.locator('.immersive-home')).toBeVisible();
});
