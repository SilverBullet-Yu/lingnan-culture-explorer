import { test, expect } from '@playwright/test';

const areas = {
  440100: ['#e6c49d', '广府文化'],
  441400: ['#adccb2', '客家文化'],
  445100: ['#efd78f', '潮汕文化'],
  440800: ['#dfe0d2'],
  810000: ['#d8d2c3', '香港'],
  820000: ['#d6c9df', '澳门'],
};

function rgb(hex) {
  return 'rgb(' + hex.slice(1).match(/../g).map(n => parseInt(n, 16)).join(', ') + ')';
}

test('SVG 分区配色与图例一致，旋转重绘后不退回旧色', async ({ page }) => {
  await page.goto('/?map=svg#atlas');
  const verify = async () => {
    for (const [code, [fill, legend]] of Object.entries(areas)) {
      await expect(page.locator('#atlas-top-' + code + ' stop').last()).toHaveAttribute('stop-color', fill);
      if (legend) {
        const swatch = page.locator('.replica-tag').filter({ hasText: legend }).locator('i');
        await expect(swatch).toHaveCSS('background-color', rgb(fill));
      }
    }
  };
  await verify();
  const surface = page.locator('[data-adcode="440100"] .atlas-surface');
  const pathBefore = await surface.getAttribute('d');
  await page.getByRole('button', { name: '地图向右旋转' }).click();
  await expect(surface).not.toHaveAttribute('d', pathBefore);
  await verify();
});

test('三维桌面地图沿用纸本底色，工具栏完整且缩放可用', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/#atlas');
  await expect(page.locator('#atlas3d-slot canvas')).toBeVisible({ timeout: 20000 });
  await expect(page.locator('.atlas-dimensional')).toHaveCSS('background-image', /grain\.webp/);
  await expect(page.locator('#replica-map')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.getByRole('button', { name: '放大地图' })).toBeInViewport({ ratio: 1 });
  const buttons = page.locator('.atlas-controls button');
  await expect(buttons).toHaveCount(6);
  for (const button of await buttons.all()) await expect(button).toBeVisible();
  const metrics = await page.locator('.atlas-controls').evaluate(el => ({
    width: el.clientWidth, scrollWidth: el.scrollWidth, pageWidth: document.documentElement.scrollWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.width);
  expect(metrics.pageWidth).toBe(1920);
  const stored = await page.locator('#atlas-zoom').textContent();
  await page.getByRole('button', { name: '放大地图' }).click();
  await expect(page.locator('#atlas-zoom')).not.toHaveText(stored);
});

test('完整地图在桌面临界宽度保留可点击的地区入口和独立图例', async ({page}) => {
  await page.goto('/#atlas');
  await expect(page.locator('#atlas3d-slot canvas')).toBeVisible({timeout:20000});
  const atlas = page.locator('dialog.guide-atlas');
  const windows = [
    [1024, 768], [1080, 601], [1080, 650], [1093, 540], [1093, 615],
    [1280, 600], [1280, 640], [1280, 650], [1280, 720], [1280, 800],
    [1440, 960], [1600, 650], [1600, 1000], [1920, 800], [1920, 1080],
    [2560, 1080], [2560, 1440], [3440, 1440],
  ];
  for (const [width, height] of windows) {
    await page.setViewportSize({width,height});
    const areas = await atlas.evaluate(root => {
      const box = s => root.querySelector(s).getBoundingClientRect();
      return {
        heading: box('.atlas-eyebrow').top - box('dialog.guide-atlas > button').bottom,
        help: box('.atlas-hover-label').top - box('.atlas-view-label').bottom,
        bottom: innerHeight - Math.max(box('.atlas-places').bottom, box('.atlas-controls').bottom),
        title: box('.atlas-view-label').top - box('.replica-header h1').bottom,
        gap: box('.atlas-controls').left - box('.atlas-places').right,
        legend: box('.replica-footer').top - box('.atlas-cultures').bottom,
      };
    });
    for (const [name, gap] of Object.entries(areas)) {
      expect.soft(gap, width + '×' + height + ' ' + name).toBeGreaterThan(0);
    }
    await atlas.locator('.atlas-places a').last().click({trial:true});
  }
});
