import { test, expect } from '@playwright/test';
const pages = ['scene/scene-cz-yingge-role', 'scene/scene-cz-yingge-team', 'scene/scene-cz-yingge-legacy'];
test('桌面图文详情页保留手记页框，路线页改用统一纸页框架，均通过常驻 HUD 导航与查看进度', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  for (const path of pages) {
    await page.goto('/?map=svg#' + path);
    await expect(page.locator('.jdesk h1')).toHaveCount(1);
    await expect(page.locator('.lingnan-hud .lh-steps')).toBeVisible();
  }
  await page.goto('/?map=svg#route/route-yingge-before');
  await expect(page.locator('.regions-spread.gz-paper h1')).toHaveCount(1);
  await expect(page.locator('.jdesk')).toHaveCount(0);
  await expect(page.locator('.lingnan-hud .lh-steps')).toBeVisible();
  await page.locator('#lh-profile-btn').click();
  await expect(page.locator('#lh-drawer')).toHaveClass(/open/);
  await page.locator('#lh-full-me').click();
  await expect(page).toHaveURL(/#me$/);
  for (const path of ['home', 'regions', 'topics/architecture', 'scene/no-such-scene']) {
    await page.goto('/?map=svg#' + path);
    await expect(page.locator('#app h1').first()).toBeVisible();
    await expect(page.locator('.jdesk')).toHaveCount(0);
  }
});
test('桌面正式页保留已有笔记收藏，并可在场景录音后到我的探索回放管理', async ({ page }) => {
  const sid = 'scene-cz-yingge-legacy';
  await page.goto('/?map=svg#home');
  await page.locator('.immersive-home').waitFor();
  await page.evaluate(id => {
    localStorage.setItem('lingnan-notes', JSON.stringify({ [id]: { text: '来自旧版的观察笔记', at: '2026-11-25T10:00:00Z' } }));
    localStorage.setItem('lingnan-favorites', JSON.stringify([id]));
  }, sid);
  await page.reload();
  await page.goto('/?map=svg#scene/' + sid);
  await expect(page.locator('#note-text')).toHaveValue('来自旧版的观察笔记');
  const toggle = page.locator('[data-rec-act="toggle"]');
  await toggle.click();
  await expect(toggle).toContainText('停止录音');
  await expect(page.locator('#rec-status')).toContainText('00:01', { timeout: 6000 });
  await toggle.click();
  await page.locator('[data-rec-act="save"]').click();
  await expect(page.locator('#rec-status')).toContainText('已保存');
  await page.goto('/?map=svg#me');
  await page.reload();
  await expect(page.locator('#takes-list [data-take-act="play"]')).toBeVisible();
  await expect(page.locator('#fav-count')).toHaveText('1');
  await expect(page.getByText('来自旧版的观察笔记', { exact: true }).first()).toBeVisible();
  await page.locator('#takes-list [data-take-act="play"]').click();
  page.once('dialog', d => d.accept());
  await page.locator('#takes-list [data-take-act="del"]').click();
  await expect(page.locator('#takes-list [data-take-act="play"]')).toHaveCount(0);
});
test('手机路线索引显示常驻 HUD 而非详情页框', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?map=svg#route');
  await expect(page.locator('.lingnan-hud')).toBeVisible();
  await expect(page.locator('.jdesk')).toHaveCount(0);
});
