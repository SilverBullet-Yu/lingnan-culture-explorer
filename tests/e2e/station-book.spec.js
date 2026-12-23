import { test, expect } from '@playwright/test';

for (const [width, height] of [[1600, 900], [1920, 1080]]) {
  test('五站手记的场景、题卡与观察入口 · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const routes = ['building/arcade-typical', 'building/chen-clan-entrance-hall',
      ...['role', 'team', 'legacy'].map(key => 'scene/scene-cz-yingge-' + key)];
    for (const route of routes) {
      const building = route.startsWith('building/');
      await page.goto('/?map=svg#' + route);
      const opener = page.locator(building ? '[data-gz-notes]' : '[data-study-open="understanding"]');
      await opener.click();
      const art = page.locator('.station-art');
      const book = page.locator('.station-book');
      await expect(art).toBeInViewport();
      await expect(book).toBeInViewport();
      await page.locator('.station-art img,.station-heading img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
      await expect(book.locator('[role="radio"]:visible')).toHaveCount(3);
      expect(await book.locator('.gz-sheet-body,.yg-scroll').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      if (building) {
        await page.locator('[data-gz-return]').click();
        await expect(opener).toBeFocused();
        expect((await page.locator('.gz-station-nav').boundingBox()).y).toBeLessThan(80);
        await opener.click();
        await art.click();
        await expect(page.locator('[data-gz-stage] iframe')).toBeVisible();
      } else {
        await page.locator('[data-study-page="story"]').click();
        await expect(art).toBeHidden();
        await expect(page.locator('.yg-photo')).toBeInViewport();
      }
    }
  });
}
