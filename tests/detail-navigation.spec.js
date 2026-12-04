import { test, expect } from '@playwright/test';

const sections = [
  ['topics', '主题索引', ['architecture', 'folk', 'food', 'nature', 'dialect', 'craft', 'history']],
  ['region', '地区资料', ['region-gz', 'region-cz', 'region-fs', 'region-mz', 'region-hk', 'region-mo']],
];

test.use({ reducedMotion: 'reduce' });

for (const width of [1600, 390]) for (const [section, label, ids] of sections) {
  test(label + '详情共享常驻 HUD 与返回层级 ' + width, async ({ page }) => {
    test.setTimeout(65000);
    await page.setViewportSize({ width, height: 900 });
    const parent = section === 'topics' ? 'topics' : 'regions';
    for (const id of ids) {
      await page.goto('/?map=svg&detail=' + id + '#' + section + '/' + id);
      await expect(page.locator('#app h1')).toBeVisible();
      const top = page.locator('.regions-top');
      await expect(top.getByRole('link', { name: '← 返回' + label, exact: true })).toHaveAttribute('href', '#' + parent);
      await expect(page.locator('.lingnan-hud')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    }
    await page.locator('.regions-top').getByRole('link', { name: '← 返回' + label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp('#' + parent + '$'));
    await expect(page.locator('#app h1')).toHaveText(label);
  });
}

test('详情保留建筑、筹备状态和潮汕拓展入口', async ({ page }) => {
  await page.goto('/?map=svg#topics/architecture');
  await expect(page.getByRole('link', { name: /建筑与街巷/ })).toHaveAttribute('href', '#route/route-gz-architecture');
  await expect(page.locator('#app .head')).not.toContainText('该主题暂无路线');
  await page.goto('/?map=svg#topics/nature');
  await expect(page.getByRole('heading', { name: '该主题暂无路线' })).toBeVisible();
  await page.goto('/?map=svg#region/region-cz');
  await expect(page.getByRole('link', { name: /进入英歌上场前的普宁案例拓展/ })).toHaveAttribute('href', '#yingge');
  await expect(page.getByRole('link', { name: '← 返回文化地图', exact: true })).toHaveAttribute('href', '#home');
  await expect(page.locator('.region-overview a[href="#route/route-yingge-before"]')).toBeVisible();
  await page.goto('/?map=svg#region/region-mo');
  await expect(page.getByRole('heading', { name: /学习内容暂未开放/ })).toBeVisible();
  await expect(page.locator('.region-coming-soon').getByRole('link', { name: /返回地区资料/ })).toHaveAttribute('href', '#regions');
});
