import { test, expect } from '@playwright/test';

// 在同一页面连续改变窗口尺寸，兼顾主验收视口、两档之间和不同宽高比。
const desktop = [
  [3840, 2160], [3440, 1440], [2560, 1080], [2560, 1440], [2240, 1260],
  [1920, 1200], [1920, 1080], [1920, 960], [1920, 800], [1600, 900],
  [1536, 864], [1536, 760], [1440, 960], [1440, 900], [1366, 768], [1280, 800],
  [1280, 720], [1280, 640], [1093, 615], [1093, 540], [1024, 768],
];

test.use({ reducedMotion: 'reduce' });

test('五站手记的插画保留左上题字和操作入口', async ({ page }) => {
  test.setTimeout(60000);
  const routes = ['building/arcade-typical', 'building/chen-clan-entrance-hall',
    ...['role', 'team', 'legacy'].map(key => 'scene/scene-cz-yingge-' + key)];
  for (const route of routes) {
    await page.goto('/?map=svg#' + route);
    await page.locator(route.startsWith('building/') ? '[data-gz-notes]' : '[data-study-open="task"]').click();
    const image = page.locator('.station-art img');
    await image.evaluate(el => el.decode());
    for (const [width, height] of desktop) {
      await page.setViewportSize({ width, height });
      // 题字绘在图像左上角，检查等比铺放时实际从左、上两边裁掉的像素。
      const crop = await image.evaluate(el => {
        const { objectPosition, objectFit } = getComputedStyle(el);
        if (!['cover', 'contain'].includes(objectFit)) throw new Error('插画应等比缩放');
        const [x, y] = objectPosition.split(' ').map(parseFloat);
        const scale = (objectFit === 'cover' ? Math.max : Math.min)(
          el.clientWidth / el.naturalWidth, el.clientHeight / el.naturalHeight);
        return Math.max(0, (el.naturalWidth * scale - el.clientWidth) * x / 100,
          (el.naturalHeight * scale - el.clientHeight) * y / 100);
      });
      expect(crop, route + ' · ' + width + '×' + height).toBeLessThanOrEqual(1);
      if (route.startsWith('building/')) {
        await expect(page.locator('.station-art span')).toBeInViewport({ ratio: 1 });
      } else {
        await expect(page.locator('.station-art')).toBeInViewport();
        await expect(page.locator('button.station-art, .station-art span, .station-art[data-lens-open]')).toHaveCount(0);
      }
      await expect(page.locator('.station-book [role=radio]:visible')).toHaveCount(3);
      const positions = await page.evaluate(() => {
        const rect = selector => document.querySelector(selector)?.getBoundingClientRect();
        const nav = rect('.gz-station-nav');
        const entry = rect('.station-art span');
        const guide = rect('.station-book button.ai-guide, .station-book [data-study-page="qa"]');
        return {
          titleClear: !nav || nav.top > innerHeight / 2,
          entryClear: !nav || nav.right < entry.left,
          bookClear: guide.left >= rect('.station-book').left && (rect('.yg-tabs')
            ? guide.right <= rect('.station-book').right && guide.top >= rect('.yg-scroll').bottom
            : guide.right <= rect('[data-gz-fold]').left && guide.bottom <= rect('.gz-sheet-body').top),
        };
      });
      expect(positions, route + ' · ' + width + '×' + height).toEqual({
        titleClear: true, entryClear: true, bookClear: true,
      });
    }
  }
});

test('英歌学习手记三张照片与收藏按钮首屏完整显示', async ({ page }) => {
  await page.goto('/?map=svg#route/route-yingge-before');
  await page.locator('[data-trip-open=notes]').click();
  const album = page.locator('[data-trip-sheet=notes] .trip-album');
  const photos = album.locator('.trip-pair img');
  await expect(photos).toHaveCount(3);
  await photos.evaluateAll(images => Promise.all(images.map(image => image.decode())));
  for (const [width, height] of desktop) {
    await page.setViewportSize({ width, height });
    const overflow = await album.evaluate(el => el.scrollHeight - el.clientHeight);
    expect(overflow, width + '×' + height).toBeLessThanOrEqual(1);
    await expect(album.locator('[data-fav]')).toBeInViewport({ ratio: 1 });
    for (const photo of await photos.all()) {
      await expect(photo).toBeInViewport({ ratio: 1 });
      const gap = await photo.evaluate(img =>
        img.nextElementSibling.getBoundingClientRect().left - img.getBoundingClientRect().right);
      expect(gap).toBeGreaterThan(0);
    }
  }
});

test('食桌玩法示例的灶台名称保持一行，说明框没有横向溢出', async ({ page }) => {
  await page.goto('/food-quiz.html');
  await page.getByRole('button', { name: '玩法说明' }).click();
  const dialog = page.locator('dialog.rules');
  await expect(dialog).toBeVisible();
  for (const [width, height] of desktop) {
    await page.setViewportSize({ width, height });
    const lines = await dialog.locator('.tut-stove').evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getClientRects().length;
    });
    expect(lines, width + '×' + height).toBe(1);
    expect(await dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect(dialog.locator('.primary')).toBeInViewport({ ratio: 1 });
  }
});

// 按物理分辨率和显示缩放换算浏览器内容区，同时模拟设备像素比。
for (const [pixelsX, pixelsY, scale] of [
  [1366, 768, 1.25], [1920, 1080, 1.25], [1920, 1080, 1.5],
  [2560, 1440, 1.25], [2560, 1440, 1.5], [3840, 2160, 2],
]) {
  const width = Math.round(pixelsX / scale);
  const height = Math.round(pixelsY / scale);
  test.describe(pixelsX + '×' + pixelsY + ' · ' + scale * 100 + '%', () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: scale });

    test('首页、广州热点和英歌站序在缩放后可见可操作', async ({ page }) => {
      await page.goto('/?map=svg#home');
      expect(await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio])).toEqual([width, height, scale]);
      const checkLayout = async (...selectors) => {
        await page.evaluate(() => document.fonts.ready);
        for (const selector of selectors) {
          await expect(page.locator(selector)).toBeInViewport({ ratio: 1 });
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      };
      await checkLayout('#lh-guide', '#lh-profile-btn', '.n-tools', '.map-stamps');
      await expect(page.locator('.home-paper-map text[data-city]')).toHaveCount(23);
      for (const pin of await page.locator('.n-marker').all()) await pin.click({ trial: true });
      await page.locator('.n-marker[data-code="440100"]').click();
      await page.getByRole('button', { name: '地点手记' }).click();
      await checkLayout('.gz-explore .book', '.gz-explore .back', '.local .beacon', '.food .beacon');
      await page.locator('.food .beacon').click();
      await checkLayout('.food .action');
      await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
      await checkLayout('.yg-back', '.yg-stations summary', '.yg-tools', '.yg-prompt');
      const [back, step, tools] = await Promise.all(['.yg-back', '.yg-stations summary', '.yg-tools']
        .map(selector => page.locator(selector).boundingBox()));
      expect(step.x).toBeGreaterThanOrEqual(back.x + back.width);
      expect(step.x + step.width).toBeLessThanOrEqual(tools.x);
      await page.locator('.yg-stations summary').click();
      await checkLayout('.navigator [aria-current="step"]');
    });
  });
}
