import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const entry = new URL('index.html', import.meta.url);
const scenes = ['start', 'play', 'result', 'gallery'];
const viewports = [[1600, 900], [1920, 1200], [1366, 768], [390, 844]];
const browser = await chromium.launch({ channel: 'msedge' });

try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const faults = [];
  page.on('pageerror', error => faults.push(error.message));
  page.on('requestfailed', request => faults.push(request.url()));
  page.setDefaultTimeout(5000);

  // 包括背景纹理和食材雪碧图。离线样稿不能依赖未提交的三地素材。
  await page.goto(entry.href);
  const sizes = await page.evaluate(async () => {
    const assets = ['wood.webp', 'ingredients.svg'].map(name => {
      const img = new Image();
      img.src = name;
      return img;
    });
    await Promise.all([...assets, ...document.images].map(img => img.decode()));
    return assets.map(img => [img.naturalWidth, img.naturalHeight]);
  });
  assert.deepEqual(sizes, [[1920, 1200], [1120, 160]]);
  assert.equal(await page.locator('.basket .dish').count(), 5);
  assert.equal(await page.locator('.slots .dish:not(.empty)').count(), 2);
  assert.equal(await page.locator('.slots .empty').count(), 1);
  assert.equal(await page.locator('.served figure').count(), 3);
  assert.deepEqual(await page.locator('.catalogue [data-count]').evaluateAll(groups =>
    groups.map(g => [g.childElementCount, g.querySelectorAll('.locked').length])
  ), [[8, 7], [9, 8], [7, 6]]);
  assert.equal(await page.locator('.locked img').count(), 0);
  assert.deepEqual(await page.locator('.locked').allTextContents(), Array(21).fill(''));

  // 检查工具栏和单幅两种读图方式。仅检查有意义的内容，竹席与窗影允许出画。
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    for (const mode of ['', '?art']) {
      await page.goto(entry.href + mode);
      if (!mode) {
        await page.keyboard.press('Tab');
        assert.equal(await page.locator('nav a:focus-visible').count(), 1);
      }
      for (const id of scenes) {
        await page.locator('#' + id).waitFor();
        assert.equal(await page.locator('.scene:visible').count(), 1);
        assert.equal(await page.locator('nav [aria-current]').getAttribute('href'), '#' + id);
        const clipped = await page.evaluate(async () => {
          await document.fonts.ready;
          const scene = document.querySelector('.scene:not([hidden])');
          const frame = scene.getBoundingClientRect();
          const problems = [];
          if (document.documentElement.scrollWidth > innerWidth) problems.push('横向溢出');
          if (innerWidth > 960 && document.documentElement.scrollHeight > innerHeight + 1) problems.push('超出首屏');
          const items = scene.querySelectorAll('img, h1, h2, h3, p, header, footer, .tag, .primary, .dish, .stoves, .catalogue span, .served figure');
          for (const el of items) {
            const box = el.getBoundingClientRect();
            if (!box.width || !box.height || box.left < frame.left - 1 || box.right > frame.right + 1 ||
              box.top < frame.top - 1 || box.bottom > frame.bottom + 1) problems.push(el.outerHTML.slice(0, 80));
          }
          return problems;
        });
        assert.deepEqual(clipped, [], width + ' ' + mode + ' ' + id + ' ' + clipped.join('、'));
        await page.keyboard.press('ArrowRight');
      }
      await page.locator('#start').waitFor();
      await page.keyboard.press('ArrowLeft');
      await page.locator('#gallery').waitFor();
      if (!mode) {
        await page.locator('nav a[href="#play"]').click();
        await page.locator('#play').waitFor();
      }
    }
    console.log(width + ' × ' + height + ' 四幕及键盘检查通过');
  }
  assert.deepEqual(faults, []);
} finally {
  await browser.close();
}
