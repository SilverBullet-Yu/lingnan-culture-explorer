import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });

async function checkScene(page, number) {
  await expect(page.locator('.lingnan-hud')).toBeHidden();
  await expect(page.locator('body > header')).toBeHidden();
  await expect(page.locator('.yg-photo')).toBeInViewport();
  await expect(page.locator('.yg-stations summary')).toContainText('第 ' + number + ' 站 · 共 3 站');
  const trigger = page.getByRole('button', { name: '学习手记' });
  await trigger.click();
  await expect(page.locator('#task-card')).toBeVisible();
  await page.getByRole('button', { name: '收起', exact: true }).click();
  await expect(page.locator('#scene-study')).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1366);
}

test('1366px 逐站进入英歌手记，返回行程后原站保持选中和焦点', async ({ page }) => {
  test.setTimeout(65000);
  await page.goto('/?map=svg#route/route-yingge-before');
  const route = page.getByRole('heading', { name: '英歌上场前', exact: true });
  await expect(route).toBeVisible();
  await expect(page.locator('.trip-bar [data-trip-count]')).toHaveText('0 / 3');
  await expect(page.locator('.trip-bar a')).toHaveAttribute('href', '#home');
  await page.getByRole('button', { name: '学习手记' }).click();
  await expect(page.getByRole('dialog').locator('[data-route-progress]')).toContainText('站点 0/3 已完成');
  await page.getByRole('button', { name: /收起英歌上场前/ }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1366);
  for (const [i, suffix] of ['role', 'team', 'legacy'].entries()) {
    const hash = '#scene/scene-cz-yingge-' + suffix;
    const entry = page.locator('.gz-stops a[href="' + hash + '"]');
    await entry.click();
    await expect(page).toHaveURL(new RegExp(hash + '$'));
    await checkScene(page, i + 1);
    await page.getByRole('link', { name: '返回路线', exact: true }).click();
    await expect(page).toHaveURL(/#route\/route-yingge-before$/);
    await expect(route).toBeVisible();
    await expect(entry).toHaveAttribute('aria-current', 'step');
    await expect(entry).toBeFocused();
  }
});

test('1366px 场景直链可返回地图，未知场景仍有引导', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await checkScene(page, 1);
  await page.getByRole('link', { name: '返回地图', exact: true }).click();
  await expect(page).toHaveURL(/#home$/);
  await expect(page.getByRole('heading', { name: '岭南游纪', exact: true })).toBeVisible();
  await page.goto('/?map=svg#scene/no-such-scene');
  await expect(page.getByRole('heading', { name: /没有找到/ })).toBeVisible();
});

test('1280px 站序与返回、全屏互不遮挡，当前站和正文可见', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
  const progress = page.locator('.yg-stations summary');
  await expect(progress).toContainText('第 3 站 · 共 3 站');
  const [back, step, tools, content] = await Promise.all(
    ['.yg-back', '.yg-stations summary', '.yg-tools', '.yg-prompt'].map(sel => page.locator(sel).boundingBox()));
  expect(step.x).toBeGreaterThanOrEqual(back.x + back.width);
  expect(step.x + step.width).toBeLessThanOrEqual(tools.x);
  expect(content.y).toBeGreaterThanOrEqual(step.y + step.height);
  await progress.click();
  const current = page.locator('.navigator [aria-current="step"]');
  await expect(current).toHaveAttribute('href', '#scene/scene-cz-yingge-legacy');
  await expect(current).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);
});

test('键盘进入我的探索，1280px 续学入口不溢出，返回时恢复焦点', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-role/task');
  await page.locator('#task-card [data-a="0"]').click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('已记录本次提交');
  await page.goto('/?map=svg#home');
  const trigger = page.locator('#lh-profile-btn');
  await expect(trigger).toBeVisible();
  await expect(trigger).toHaveAttribute('href', '#me');
  await trigger.press('Enter');
  await expect(page.locator('#regions-heading')).toBeFocused();
  await page.setViewportSize({ width: 1280, height: 720 });
  const resume = page.locator('[data-resume] a');
  await expect(resume).toHaveAttribute('href', '#scene/scene-cz-yingge-team');
  await expect(resume).toBeVisible();
  expect(await resume.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await resume.press('Enter');
  await expect(page.locator('.yg-stations summary')).toContainText('第 2 站 · 共 3 站');
  await page.getByRole('button', { name: '学习手记' }).press('Enter');
  await expect(page.locator('#task-card')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '学习手记' })).toBeFocused();
  await page.getByRole('link', { name: '返回我的探索' }).press('Enter');
  await expect(resume).toBeFocused();
});
