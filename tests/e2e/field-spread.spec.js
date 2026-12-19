import { test, expect } from '@playwright/test';

for (const [key, title] of [['topics', '主题'], ['route', '路线'], ['me', '我的探索']]) {
  test(title + '保留左右手记布局与主要入口', async ({ page }) => {
    await page.setViewportSize({ width: 1018, height: 770 });
    await page.goto('/#' + key);
    const spread = page.locator('.field-section');
    await expect(spread.locator('h1')).toHaveText(key === 'me' ? title : '岭南图录');
    const folio = spread.locator('.regions-folio');
    await expect(folio).toBeVisible();
    const [left, right] = await Promise.all([spread.locator('.regions-left').boundingBox(), folio.boundingBox()]);
    expect(left.x + left.width).toBeLessThanOrEqual(right.x);
    if (key === 'me') {
      await expect(spread.locator('[data-start] a')).toHaveAttribute('href', '#home');
      await expect(folio.locator('a[href="#food-quiz"]')).toBeVisible();
      await expect(folio.locator('a[href="#workshop"]')).toBeVisible();
      await page.locator('#lh-guide').click();
    } else {
      await expect(spread.locator('.guide-tabs [aria-current]')).toHaveText(title);
      const second = spread.locator('button.field-row').filter({ hasText: key === 'route' ? '英歌上场前' : '声音与协作' });
      await second.click();
      await expect(second).toHaveAttribute('aria-pressed', 'true');
      await expect(folio.locator('.regions-entry')).toHaveAttribute('href', key === 'route' ? '#route/route-yingge-before' : '#scene/scene-cz-yingge-team');
      await spread.getByRole('link', { name: '地区', exact: true }).click();
    }
    await expect(page).toHaveURL(/#regions$/);
    await expect(page.locator('.guide-tabs [aria-current]')).toHaveText('地区');
  });
}
