import { expect, test } from '@playwright/test';

const circles = [
  ['guangfu', '一盅两件，街巷有人情', ['region-gz', 'region-fs']],
  ['kejia', '围屋里的家，山歌里的乡', ['region-mz']],
  ['chaoshan', '一席工夫茶，慢慢道来', ['region-cz']],
];

for (const width of [1600, 390]) {
  test.describe(width + 'px 文化圈', () => {
    test.use({ viewport: { width, height: 900 }, hasTouch: width === 390, reducedMotion: 'reduce' });

    test('三页共用常驻 HUD 并返回文化地图', async ({ page }) => {
      test.setTimeout(70000);
      const activate = el => width === 390 ? el.tap() : el.click();
      for (const [key, title, regions] of circles) {
        const hash = '#culture/' + key;
        await page.goto('/?map=svg&circle=' + key + '#atlas');
        await activate(page.locator('.replica-legend a[href="' + hash + '"]'));
        await expect(page).toHaveURL(new RegExp(hash + '$'));
        await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
        const top = page.locator('.regions-top');
        const back = top.getByRole('link', { name: '← 返回文化地图', exact: true });
        await expect(back).toBeVisible();
        await expect(back).toHaveAttribute('href', '#home');
        await expect(page.locator('.lingnan-hud')).toBeVisible();
        await expect(page.locator('.culture-overview .region-card a')).toHaveCount(regions.length);
        for (const id of regions) await expect(page.locator('.culture-overview .region-card a[href="#region/' + id + '"]')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        await activate(back);
        await expect(page.getByRole('heading', { name: '岭南游纪', exact: true })).toBeVisible();
        await expect(page).toHaveURL(/#home$/);
      }
    });

    test('潮汕文化圈仅提供正式图文场景，浏览器返回仍回到文化圈', async ({ page }) => {
      const activate = el => width === 390 ? el.tap() : el.click();
      await page.goto('/?map=svg#culture/chaoshan');
      const overview = page.locator('.culture-overview');
      await expect(overview.getByRole('heading', { name: '按主题找场景' })).toBeVisible();
      await expect(page.locator('#app .yingge-entry-card, #app a[href^="#yingge"], #app a[href*="yingge/index.html"], #app .yingge-embed-frame')).toHaveCount(0);
      await expect(overview.locator('a[href^="#scene/"]')).toHaveCount(3);
      await activate(overview.locator('a[href="#scene/scene-cz-yingge-role"]'));
      await expect(page).toHaveURL(/#scene\/scene-cz-yingge-role$/);
      await expect(page.locator('.crumb, .crumb2').getByRole('link', { name: /返回路线/ })).toHaveAttribute('href', '#route/route-yingge-before');
      await page.goBack();
      await expect(page).toHaveURL(/#culture\/chaoshan$/);
      await expect(overview.getByRole('heading', { name: '按主题找场景' })).toBeVisible();
      await expect(page.locator('.lingnan-hud')).toBeVisible();
    });
  });
}

test('广府饮食无正式场景，筛选后仍保留地区卡', async ({ page }) => {
  await page.goto('/?map=svg#culture/guangfu');
  const overview = page.locator('.culture-overview');
  const food = overview.getByRole('button', { name: '地方饮食', exact: true });
  await food.click();
  await expect(food).toHaveAttribute('aria-pressed', 'true');
  await expect(overview.locator('a[href^="#scene/"]')).toHaveCount(0);
  await expect(overview.locator('.culture-empty')).toContainText('这个主题暂无学习场景');
  await expect(overview.locator('.region-card')).toHaveCount(2);
});

test('潮汕主题筛选更新真实场景列表并保留地区卡', async ({ page }) => {
  await page.goto('/?map=svg#culture/chaoshan');
  const overview = page.locator('.culture-overview');
  const food = overview.getByRole('button', { name: '地方饮食', exact: true });
  const folk = overview.getByRole('button', { name: '节庆与民俗', exact: true });
  const scenes = overview.locator('a[href^="#scene/"]');
  await food.click();
  await expect(scenes).toHaveCount(0);
  await folk.click();
  await expect(folk).toHaveAttribute('aria-pressed', 'true');
  await expect(scenes).toHaveCount(3);
  for (const suffix of ['role', 'team', 'legacy']) {
    await expect(overview.locator('a[href="#scene/scene-cz-yingge-' + suffix + '"]')).toBeVisible();
  }
  await expect(overview.locator('.region-card')).toHaveCount(1);
});
