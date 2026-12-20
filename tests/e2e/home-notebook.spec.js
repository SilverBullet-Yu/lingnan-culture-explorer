import { expect, test } from '@playwright/test';

const places = [
  ['广州', 'guangzhou', '广州 · 广府', '西关 · 恩宁路', '檐下的路'],
  ['普宁 · 英歌', 'chaoshan', '潮汕 · 普宁', '普宁 · 英歌上场前', '一起举槌'],
  ['河源', 'heyuan', '河源 · 客家', '和平县 · 墩头村', '出缸以后'],
];

for (const [width, height] of [[1440, 900], [1366, 768], [390, 844]]) {
  test.describe(width + 'px 地点探索', () => {
    const mobile = width === 390;
    test.use({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce' });
    const activate = locator => mobile ? locator.tap() : locator.press('Enter');

    test('纸签进入三地探索页，手记完整可见，收起与返回时归还焦点', async ({ page }) => {
      test.setTimeout(65000);
      const faults = [];
      page.on('pageerror', error => faults.push(error.message));
      await page.goto('/');
      await expect(page.locator('.home-paper-map')).toBeVisible();
      const note = page.locator('#gz-book');
      const handle = page.getByRole('button', { name: '地点手记' });
      for (const [label, slug, title, place, question] of places) {
        const marker = page.getByRole('button', { name: label, exact: true });
        await expect(marker).toBeVisible();
        await activate(marker);
        await expect(page).toHaveURL(new RegExp('#explore/' + slug + '$'));
        await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
        await expect(page.locator('.gz-explore .place')).toHaveText(place);
        await expect(page.getByRole('link', { name: '返回地图', exact: true })).toBeInViewport({ ratio: 1 });
        await expect(page.locator('.lingnan-hud')).toBeHidden();
        await expect(note).toBeHidden();
        await expect(handle).toHaveAttribute('aria-expanded', 'false');
        await activate(handle);
        await expect(note).toBeInViewport({ ratio: 1 });
        // 展开时入口会隐藏，仍需同步它所控制的手记状态。
        await expect(page.locator('.gz-explore .handle[aria-controls="gz-book"]')).toHaveAttribute('aria-expanded', 'true');
        await expect(note.getByRole('heading', { name: question })).toBeVisible();
        const close = note.getByRole('button', { name: '收起' });
        await expect(close).toBeFocused();
        await activate(close);
        await expect(note).toBeHidden();
        await expect(handle).toHaveAttribute('aria-expanded', 'false');
        await expect(handle).toBeFocused();
        await page.goBack();
        await expect(page.locator('.immersive-home')).toBeVisible();
        await expect(marker).toBeFocused();
        await expect(marker).toHaveAttribute('aria-current', 'location');
        await expect(page.locator('.n-marker[aria-current="location"]')).toHaveCount(1);
      }
      await expect(page.locator('.n-travel small')).toContainText('已到访 3 / 3 地');
      await expect(page.locator('.n-trail .thread')).toHaveCount(2);
      expect(faults).toEqual([]);
    });

    test('普宁纸签经民俗文化进入三站英歌行程，逐级返回地图', async ({ page }) => {
      test.setTimeout(60000);
      await page.goto('/');
      const marker = page.getByRole('button', { name: '普宁 · 英歌', exact: true });
      await expect(marker).toBeVisible();
      await activate(marker);
      await expect(page).toHaveURL(/#explore\/chaoshan$/);
      const local = page.getByRole('button', { name: '民俗文化' });
      await expect(local).toHaveAttribute('data-destination', '#route/route-yingge-before');
      await activate(local);
      await expect(page).toHaveURL(/#route\/route-yingge-before$/);
      await expect(page.locator('.gz-stops a')).toHaveCount(3);
      await activate(page.getByRole('link', { name: '从首站开始', exact: true }));
      await expect(page).toHaveURL(/#scene\/scene-cz-yingge-role$/);
      await activate(page.getByRole('link', { name: '返回路线', exact: true }));
      await expect(page.locator('.gz-stops a[aria-current="step"]')).toBeFocused();
      await activate(page.getByRole('link', { name: '返回潮汕', exact: true }));
      await expect(page).toHaveURL(/#explore\/chaoshan$/);
      await expect(local).toBeFocused();
      await activate(page.getByRole('link', { name: '返回地图', exact: true }));
      await expect(page).toHaveURL(/#home$/);
      await expect(marker).toBeFocused();
    });
  });
}

test('桌面地图悬停不导航，点击后可用 Escape 逐级收起手记并返回纸签', async ({ page }) => {
  await page.goto('/#home');
  for (const [name, slug] of places) {
    const pin = page.getByRole('button', { name, exact: true });
    await pin.hover();
    await expect(page).toHaveURL(/#home$/);
    await expect(pin).not.toHaveAttribute('aria-pressed');
    await expect(page.locator('#home-location-note')).toBeHidden();
    await expect(page.locator('.gz-explore')).toHaveCount(0);
    await pin.click();
    await expect(page).toHaveURL(new RegExp('#explore/' + slug + '$'));
    const handle = page.getByRole('button', { name: '地点手记' });
    await handle.click();
    await expect(page.locator('#gz-book')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#gz-book')).toBeHidden();
    await expect(handle).toBeFocused();
    await expect(page).toHaveURL(new RegExp('#explore/' + slug + '$'));
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/#home$/);
    await expect(pin).toBeFocused();
  }
});
