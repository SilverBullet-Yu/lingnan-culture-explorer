import { test, expect } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('损坏的活动条目不影响站内回看，站外地址只显示文字', async ({ page }) => {
  const target = '#scene/scene-cz-yingge-team';
  await page.addInitScript(hash => localStorage.setItem('lingnan-trace', JSON.stringify([
    null, { text: 42 }, { text: '异常回看', hash: 'https://example.com/' },
    { text: '有效回看', hash },
  ])), target);
  await page.goto('/?map=svg#home');
  await page.locator('#lh-profile-btn').click();
  const activity = page.locator('.guide-activity');
  await activity.locator('summary').click();
  await expect(activity.locator('p')).toHaveCount(2);
  await expect(activity).toContainText('异常回看');
  await expect(activity.locator('a')).toHaveCount(1);
  const link = activity.getByRole('link', { name: /有效回看/ });
  await expect(link).toHaveAttribute('href', target);
  await link.click();
  await expect(page.locator('.yg-stations summary')).toContainText('第 2 站');
});

for (const [width, height] of [[1422, 844], [1920, 1080]]) {
  test('首页、图录与我的探索共用进度栏，实景行程和站点使用页内导航 ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const hud = page.locator('.lingnan-hud');
    const profile = page.locator('#lh-profile-btn');
    for (const key of ['home', 'regions', 'route', 'me']) {
      await page.goto('/?map=svg#' + key);
      await expect(page.locator('#app h1')).toBeVisible();
      await expect(hud).toBeVisible();
      await expect(page.locator('#lh-progress')).toContainText('0/5');
      const back = page.locator('#lh-back-map');
      if (key === 'home') await expect(back).toBeHidden();
      else await expect(back).toBeVisible();
      if (key === 'me') await expect(profile).toBeHidden();
      else {
        await profile.click();
        await expect(page).toHaveURL(/#me$/);
        await expect(page.locator('#app h1')).toHaveText('我的探索');
        await back.click();
        await expect(page).toHaveURL(/#home$/);
      }
    }
    await page.goto('/?map=svg#route/route-yingge-before');
    await expect(page.locator('[data-trip-count]')).toHaveText('0 / 3');
    await expect(hud).toBeHidden();
    await page.locator('[data-route-next]').click();
    await expect(page.locator('.yg-stations summary')).toContainText('第 1 站 · 共 3 站');
    await expect(page.locator('.yg-back')).toHaveAttribute('href', '#route/route-yingge-before');
    await expect(hud).toBeHidden();
  });
}

test('顶栏进入图录，切换三项分类，键盘收起地图并回到原入口', async ({ page }) => {
  await page.setViewportSize({ width: 1422, height: 844 });
  await page.goto('/?map=svg#home');
  const guide = page.locator('#lh-guide');
  await expect(guide).toBeVisible();
  await guide.press('Enter');
  await expect(page).toHaveURL(/#regions$/);
  const nav = page.getByRole('navigation', { name: '图录分类' });
  const links = nav.getByRole('link');
  await expect(links).toHaveCount(3);
  for (const [id, name] of [['topics', '主题'], ['route', '路线'], ['regions', '地区']]) {
    const link = links.filter({ hasText: name });
    await link.press('Enter');
    await expect(page).toHaveURL(new RegExp('#' + id + '$'));
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(nav.locator('[aria-current]')).toHaveCount(1);
  }
  const trigger = page.locator('.guide-map');
  await trigger.press('Enter');
  const map = page.locator('dialog.guide-atlas');
  await expect(map).toBeVisible();
  await expect(map.getByRole('button', { name: /收起地图/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(map).toBeHidden();
  await expect(page).toHaveURL(/#regions$/);
  await expect(trigger).toBeFocused();
});

test('页面进度与探索足迹在刷新后持续保留', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await page.getByRole('button', { name: '学习手记' }).click();
  await page.locator('[data-understanding="0"]').click();
  await page.locator('[data-understanding-submit]').click();
  await expect(page.locator('[data-scene-completion]')).toContainText('已完成');
  await page.locator('[data-study-page="note"]').click();
  const favorite = page.locator('[data-fav="scene-cz-yingge-role"]');
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await page.locator('.yg-back').click();
  await expect(page.locator('#lh-progress')).toContainText('1/5');
  await page.locator('#lh-profile-btn').click();
  await expect(page.locator('#fav-count')).toHaveText('1');
  await expect(page.locator('.field-records')).toContainText('角色与装备');
  await expect(page.locator('.field-records')).toContainText('探索足迹');
  await expect(page.getByRole('progressbar', { name: '场景进度' })).toHaveAttribute('value', '1');
});
