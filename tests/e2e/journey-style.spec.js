import { test, expect } from '@playwright/test';

test('实景、行程和内嵌体验沿用地点页的返回纸签', async ({ page }) => {
  const appearance = locator => locator.evaluate(el => {
    const css = getComputedStyle(el);
    return [css.backgroundColor, css.color, css.borderTopColor];
  });
  await page.goto('/?map=svg#explore/guangzhou');
  const reference = await appearance(page.locator('.gz-explore .back'));
  for (const [hash, selector, embedded] of [
    ['route/route-gz-architecture', '.trip-bar a'],
    ['building/arcade-typical', '.gz-building-bar a'],
    ['scene/scene-cz-yingge-role', '.yg-back'],
    ['food-quiz', '.back-map', true],
    ['workshop', '.back-to-site', true],
  ]) {
    await page.goto('/?map=svg&view=' + hash + '#' + hash);
    const doc = embedded ? page.frameLocator('iframe') : page;
    await expect.poll(() => appearance(doc.locator(selector).first()), { message: hash }).toEqual(reference);
  }
});

test('笔记本手记页签不遮挡保存，缩小窗口后工坊可直接织布', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await page.locator('[data-study-open=understanding]').click();
  await page.locator('[data-study-page=note]').click();
  await expect(page.locator('.journal-note').getByRole('button', { name: '保存笔记', exact: true })).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/?map=svg&view=weave#workshop');
  const frame = page.frameLocator('iframe');
  await frame.locator('#workshop-opening button').click();
  await expect(frame.locator('#workshop-action')).toBeInViewport({ ratio: 1 });
  await frame.locator('#workshop-action').click();
  await expect(frame.locator('#stage-count')).toHaveText('1 / 12 行');
});
