import { expect, test } from '@playwright/test';

const routes = [
  ['建筑与街巷', 'route-gz-architecture', ['#building/arcade-typical', '#building/chen-clan-entrance-hall']],
  ['英歌上场前', 'route-yingge-before', ['#scene/scene-cz-yingge-role', '#scene/scene-cz-yingge-team', '#scene/scene-cz-yingge-legacy']],
];

const modules = [
  ['饮食', 'food', '岭南食桌', '进入岭南食桌', '#food-quiz', '岭南美食合成猜菜'],
  ['技艺', 'craft', '墩头蓝织染工坊', '进入工坊', '#workshop', '墩头蓝织染工坊'],
];

for (const [width, height] of [[1366, 768], [1920, 1080]]) {
  test.describe('图录分类 ' + width + 'px', () => {
    test.use({ viewport: { width, height }, reducedMotion: 'reduce' });

    test('两地行程分别展示站序和路线入口，筹备主题不导航', async ({ page }) => {
      await page.goto('/?map=svg#route');
      const index = page.locator('[data-h5-page="route"]');
      const folio = index.locator('#field-sheet');
      await expect(index.getByRole('button')).toHaveCount(routes.length);
      for (const [title, id, stops] of routes) {
        const entry = index.getByRole('button', { name: new RegExp(title) });
        await entry.press('Enter');
        await expect(entry).toHaveAttribute('aria-pressed', 'true');
        await expect(index.locator('[aria-pressed="true"]')).toHaveCount(1);
        await expect(folio.getByRole('heading', { name: title, exact: true })).toBeVisible();
        const links = folio.locator('.field-journey a');
        await expect(links).toHaveCount(stops.length);
        for (const [position, href] of stops.entries()) {
          await expect(links.nth(position)).toHaveAttribute('href', href);
        }
        await expect(folio.getByRole('link', { name: /打开实景行程/ })).toHaveAttribute('href', '#route/' + id);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      }
      await index.getByRole('link', { name: '主题', exact: true }).click();
      const topics = page.locator('[data-h5-page="topics"] .guide-picks');
      await expect(topics.getByRole('link')).toHaveText(['建筑', '民俗', '饮食', '技艺']);
      await expect(page.locator('#app a[href="#topics/nature"], #app a[href="#topics/dialect"], #app a[href="#topics/history"]')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });

    for (const [type, slug, title, action, href, frame] of modules) {
      test(type + '主题进入' + title + '并保留来源', async ({ page }) => {
        await page.goto('/?map=svg#route');
        await page.getByRole('navigation', { name: '图录分类' }).getByRole('link', { name: '主题' }).click();
        const entry = page.getByRole('link', { name: type, exact: true });
        await entry.press('Enter');
        await expect(entry).toHaveAttribute('aria-current', 'page');
        const folio = page.locator('#field-sheet');
        await expect(folio.getByRole('heading', { name: title, exact: true })).toBeVisible();
        const link = folio.getByRole('link', { name: new RegExp(action) });
        await expect(link).toHaveAttribute('href', href);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        await link.click();
        await expect(page).toHaveURL('/?map=svg' + href);
        const embed = page.locator('iframe[title="' + frame + '"]');
        await expect(embed).toBeVisible();
        await expect(embed).toHaveAttribute('data-return', '#topics/' + slug);
      });
    }
  });
}
