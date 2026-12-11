import { test, expect } from '@playwright/test';

const keys = ['home', 'regions', 'route', 'me'];
for (const width of [1422, 390]) {
  test('常驻 HUD 顶栏、进度条与个人中心抽屉在各页一致 ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const key of [...keys, 'route/route-yingge-before', 'scene/scene-cz-yingge-role']) {
      await page.goto('/?map=svg#' + key);
      const hud = page.locator('.lingnan-hud');
      await expect(hud).toBeVisible();
      await expect(page.locator('#lh-progress')).toBeVisible();
      const backBtn = page.locator('#lh-back-map');
      if (key === 'home') await expect(backBtn).toBeHidden();
      else await expect(backBtn).toBeVisible();

      const profileBtn = page.locator('#lh-profile-btn');
      await profileBtn.click();
      const drawer = page.locator('#lh-drawer');
      await expect(drawer).toHaveClass(/open/);
      await expect(drawer.getByRole('heading', { name: '个人中心' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(drawer).not.toHaveClass(/open/);
    }
  });
}

test('常驻目录：五项入口、当前项与键盘关闭', async ({ page }) => {
  await page.setViewportSize({ width: 1422, height: 844 });
  await page.goto('/?map=svg#route');
  const trigger = page.locator('#lh-menu-btn');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  const menu = page.locator('#lh-menu');
  await expect(menu).toBeVisible();
  const links = menu.getByRole('navigation').getByRole('link');
  await expect(links).toHaveCount(5);
  await expect(links.filter({ hasText: '文化路线' })).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await links.filter({ hasText: '地区资料' }).click();
  await expect(page).toHaveURL(/#regions$/);
  await trigger.click();
  await expect(page.locator('#lh-menu nav a[href="#regions"]')).toHaveAttribute('aria-current', 'page');
});

test('页面进度与探索足迹在刷新后持续保留', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await expect(page.locator('.lh-steps')).toBeVisible();
  await page.locator('[data-fav="scene-cz-yingge-role"]').first().click();
  await page.reload();
  await page.locator('#lh-profile-btn').click();
  const drawer = page.locator('#lh-drawer');
  await expect(drawer).toHaveClass(/open/);
  await expect(drawer).toContainText('角色与装备');
  await expect(drawer).toContainText('探索足迹追踪');
});
