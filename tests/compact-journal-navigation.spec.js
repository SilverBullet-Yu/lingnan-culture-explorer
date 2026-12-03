import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });

const routes = [
  ['route-gz-city-life', '西关生活手记', ['scene-gz-xiguan', 'scene-gz-street']],
  ['route-yingge-before', '英歌上场前', ['scene-cz-yingge-role', 'scene-cz-yingge-team', 'scene-cz-yingge-legacy']],
];

async function checkHud(page) {
  const hud = page.locator('.lingnan-hud');
  await expect(hud).toBeVisible();
  await expect(page.locator('body > header')).toBeHidden();
  await expect(page.locator('#lh-back-map')).toBeVisible();
  await expect(page.locator('.lh-steps')).toBeVisible();
  await page.locator('#lh-profile-btn').tap();
  await expect(page.locator('#lh-drawer')).toHaveClass(/open/);
  await page.locator('#lh-drawer-close').tap();
  await expect(page.locator('#lh-drawer')).not.toHaveClass(/open/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
}

for (const [id, title, scenes] of routes) {
  test('390px ' + title + '：路线和各场景共用常驻进度条并能返回', async ({ page }) => {
    test.setTimeout(65000);
    const hash = '#route/' + id;
    await page.goto('/?map=svg' + hash);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await checkHud(page);
    for (const sid of scenes) {
      await page.locator('a.card.timeline[href="#scene/' + sid + '"]').tap();
      await expect(page).toHaveURL(new RegExp('#scene/' + sid + '$'));
      await expect(page.locator('.scene-cover')).toBeVisible();
      await expect(page.locator('.scenehead')).toHaveCount(0);
      await checkHud(page);
      await page.getByRole('link', { name: '返回路线', exact: true }).tap();
      await expect(page).toHaveURL(new RegExp(hash + '$'));
      await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    }
  });
}

test('390px 场景页的常驻顶栏可返回文化地图，未知场景仍有兜底', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-gz-xiguan');
  await checkHud(page);
  await page.locator('#lh-back-map').tap();
  await expect(page).toHaveURL(/#home$/);
  await expect(page.getByRole('heading', { name: '岭南游纪', exact: true })).toBeVisible();
  await page.goto('/?map=svg#scene/no-such-scene');
  await expect(page.getByRole('heading', { name: /没有找到/ })).toBeVisible();
});
