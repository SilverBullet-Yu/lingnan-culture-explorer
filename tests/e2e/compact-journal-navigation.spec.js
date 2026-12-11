import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });

const routes = [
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
      await page.locator('.gz-stops .gz-tile a.gz-action[href="#scene/' + sid + '"]').tap();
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
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await checkHud(page);
  await page.locator('#lh-back-map').tap();
  await expect(page).toHaveURL(/#home$/);
  await expect(page.getByRole('heading', { name: '岭南游纪', exact: true })).toBeVisible();
  await page.goto('/?map=svg#scene/no-such-scene');
  await expect(page.getByRole('heading', { name: /没有找到/ })).toBeVisible();
});

test('320px 站序独占一行，当前站在栏内可见，正文不被遮挡', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
  const progress = page.locator('#lh-progress');
  const profile = page.locator('#lh-profile-btn');
  const current = progress.locator('.lh-step.is-active');
  const cover = page.locator('.scene-cover');
  await expect(cover).toBeVisible();
  await expect(current).toHaveAttribute('href', '#scene/scene-cz-yingge-legacy');
  const [bar, button, step, content] = await Promise.all(
    [progress, profile, current, cover].map(locator => locator.boundingBox()));
  expect(bar.y).toBeGreaterThanOrEqual(button.y + button.height);
  expect(step.x).toBeGreaterThanOrEqual(bar.x);
  expect(step.x + step.width).toBeLessThanOrEqual(bar.x + bar.width);
  expect(content.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('打开个人中心时聚焦关闭按钮，关闭后焦点回到入口', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lingnan-progress', JSON.stringify({ 'route-gz-architecture:chen-clan-entrance-hall': true })));
  await page.goto('/?map=svg#home');
  const trigger = page.locator('#lh-profile-btn');
  const close = page.locator('#lh-drawer-close');
  await expect(close).not.toBeVisible();
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(close).toBeFocused();
  await page.setViewportSize({ width: 320, height: 720 });
  const resume = page.getByRole('link', { name: /^继续学习：/ });
  await expect(resume).toBeVisible();
  expect(await resume.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(await resume.evaluate(el => el.clientWidth));
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#lh-full-me')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(close).not.toBeVisible();
  await expect(trigger).toBeFocused();
});
