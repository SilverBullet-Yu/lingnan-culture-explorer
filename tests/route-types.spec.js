import { expect, test } from '@playwright/test';

const groups = [
  ['建筑', '建筑与街巷', 'route-gz-architecture'],
  ['民俗', '英歌上场前', 'route-yingge-before'],
];

for (const width of [1366, 390]) {
  test('文化路线按类型分组，筹备类型不导航 · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/?map=svg#route');
    const index = page.locator('[data-h5-page="route"]');
    const folio = index.locator('#field-sheet');
    for (const [type, title, id] of groups) {
      const group = index.getByRole('group', { name: type, exact: true });
      await expect(group.getByRole('heading', { name: type, exact: true })).toBeVisible();
      const entry = group.getByRole('button', { name: new RegExp(title) });
      await entry.press('Enter');
      await expect(entry).toHaveAttribute('aria-pressed', 'true');
      await expect(folio.getByRole('heading', { name: title, exact: true })).toBeVisible();
      await expect(folio.getByRole('link', { name: /查看路线/ })).toHaveAttribute('href', '#route/' + id);
    }
    const food = index.getByRole('group', { name: '饮食', exact: true });
    await expect(food.getByRole('heading', { name: '饮食', exact: true })).toBeVisible();
    await expect(food).toContainText('筹备中');
    await expect(food.getByRole('link')).toHaveCount(0);
    await expect(food.getByRole('button')).toHaveCount(0);
    const planned = index.getByRole('group', { name: '其他文化类型', exact: true });
    await expect(planned).toContainText('筹备中');
    for (const label of ['自然景观', '方言与地方词语', '非遗技艺', '地方历史人物与故事']) await expect(planned.getByText(label, { exact: true })).toBeVisible();
    await expect(planned.getByRole('link')).toHaveCount(0);
    await expect(planned.getByRole('button')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
