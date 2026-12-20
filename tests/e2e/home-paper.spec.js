import { expect, test } from '@playwright/test';

const cities = '广州 韶关 深圳 珠海 汕头 佛山 江门 湛江 茂名 肇庆 惠州 梅州 汕尾 河源 阳江 清远 东莞 中山 潮州 揭阳 云浮 香港 澳门'.split(' ');
const paper = page => page.locator('.home-paper-map');
const marker = (page, code) => page.locator('.n-marker[data-code="' + code + '"]');

test('首页标题不再显示重复的地图总览题签', async ({ page }) => {
  await page.goto('/#home');
  const home = page.locator('.immersive-home');
  await expect(home.getByRole('heading', { name: '岭南游纪' })).toBeVisible();
  await expect(home.locator('.n-ink')).not.toContainText('田野手记 · 地图总览');
});

for (const [width, height] of [[1366, 768], [1163, 878], [390, 844]]) {
  test(width + 'px：首页主副标题与纸本地图分开', async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#home');
    const heading = page.getByRole('heading', { name: '岭南游纪' });
    const subtitle = page.getByRole('heading', { name: '粤港澳文化地图', exact: true });
    await expect(heading).toBeInViewport({ ratio: 1 });
    await expect(subtitle).toBeInViewport({ ratio: 1 });
    await expect(paper(page).locator('#hpm-province-rim')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    // 标题叠在整屏舞台的留白处，用实际省界轮廓核验间距。
    const collisions = await page.locator('.n-ink').evaluate(intro => {
      const { left, right, top, bottom } = intro.getBoundingClientRect();
      const matrix = document.querySelector('.home-paper-terrain').getScreenCTM();
      const paths = [...document.querySelectorAll('.home-paper-map defs path[id^="hpm-c"]')];
      return paths.filter(path => {
        const length = path.getTotalLength();
        for (let d = 0; d <= length; d += 1) {
          const p = path.getPointAtLength(d).matrixTransform(matrix);
          if (p.x >= left - 12 && p.x <= right + 12 && p.y >= top - 12 && p.y <= bottom + 12) return true;
        }
        return false;
      }).map(path => path.id);
    });
    expect(collisions).toEqual([]);
    const subtitleEnd = await subtitle.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().right;
    });
    expect(subtitleEnd).toBeLessThanOrEqual(width - 16);
  });
}

for (const [width, height] of [[1163, 878], [390, 844]]) {
  test(width + 'px：纸本地图保留全部地名，标签避开分区和三站', async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#home');
    await expect(paper(page)).toBeVisible();
    const labels = paper(page).locator('text[data-city]');
    await expect(labels).toHaveCount(23);
    expect((await labels.allTextContents()).sort()).toEqual(cities.sort());
    await expect(paper(page)).toHaveAccessibleDescription(/(?=.*广州)(?=.*(?:普宁|潮汕))(?=.*河源)/);
    await expect(paper(page)).not.toHaveAccessibleDescription(/两站|两处/);
    await expect(page.locator('.n-marker')).toHaveCount(3);
    await expect(marker(page, '440100')).toBeVisible();
    await expect(marker(page, '445200')).toBeVisible();
    await expect(marker(page, '441600')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const collisions = await page.evaluate(() => {
      const selectors = '.home-paper-map text[data-city], .home-paper-map #hpm-labels text, .n-mark-label, .n-pin-dot';
      const boxes = [...document.querySelectorAll(selectors)].map(node => ({
        name: node.textContent || node.closest('.n-marker').dataset.city + '定位点',
        box: node.getBoundingClientRect(),
      }));
      const overlaps = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5
        && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
      return boxes.flatMap(({ name, box }, i) => [
        ...(!box.width || !box.height || box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight ? [name + '超出画面'] : []),
        ...boxes.slice(i + 1).filter(next => overlaps(box, next.box)).map(next => name + '／' + next.name),
      ]);
    });
    expect(collisions).toEqual([]);
    if(width===390){
      const leader=paper(page).locator('line[data-city-leader="中山"]');
      await expect(leader).toHaveAttribute('x1','230.7');
      await expect(leader).toHaveAttribute('y1','203.2');
    }
  });
}

test('首页使用原省图的几何、分区、描边和比例尺', async ({ page }) => {
  const sharedAsset = page.waitForResponse(response => new URL(response.url()).pathname === '/assets/home-provincial-map.svg');
  await page.goto('/#home');
  await expect(paper(page)).toBeVisible();
  const svgText = await (await sharedAsset).text();
  const differences = await paper(page).evaluate((svg, sourceText) => {
    const original = new DOMParser().parseFromString(sourceText, 'image/svg+xml');
    return ['defs', '#hpm-zones', '#hpm-province-rim', '#hpm-prefecture-borders', '#hpm-scalebar']
      .filter(selector => {
        const layer = svg.querySelector(selector).cloneNode(true);
        // 比例尺沿用原图，仅在运行时平移以避让工具栏。
        if (selector === '#hpm-scalebar') layer.removeAttribute('style');
        return !layer.isEqualNode(original.querySelector(selector));
      });
  }, svgText);
  expect(differences).toEqual([]);
});

test('缩放、平移与复位实际更新首页纸本地图，选站跟随并可打开手记', async ({ page }) => {
  await page.goto('/?map=svg#home');
  const rim = paper(page).locator('#hpm-province-rim');
  const box = async () => await rim.boundingBox();
  await expect(rim).toBeVisible();
  // 页面入场时有位移，等动画结束再按屏幕坐标比较复位精度。
  await page.locator('#app > *').first().evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  const original = await box();
  await expect(page.getByRole('button', { name: '视角', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '地图向左旋转' })).toHaveCount(0);
  const pin = marker(page, '440100');
  const dot = pin.locator('.n-pin-dot');
  const x = (await dot.boundingBox()).x;
  // 河源是底图之外另行定位的站点，单独核对它与省界的相对位移。
  const heyuan = marker(page, '441600').locator('.n-pin-dot');
  await expect(heyuan).toBeVisible();
  const initialHeyuan = await heyuan.boundingBox();
  const status = page.locator('#atlas-status[aria-live="polite"]');
  await page.getByRole('button', { name: '放大地图' }).click();
  await expect(page.locator('#atlas-zoom')).toHaveText('125%');
  await expect(status).toContainText('125%');
  const zoomed = await box();
  expect(zoomed.width).toBeGreaterThan(original.width);
  expect((await dot.boundingBox()).x).not.toBeCloseTo(x);
  const zoomedHeyuan = await heyuan.boundingBox();
  expect(zoomedHeyuan.x).not.toBeCloseTo(initialHeyuan.x);

  /* 拖动起点选在地图右侧海域，避免按住站点标记；拖动后地图左移、缩放不变。 */
  const stage = await page.locator('.immersive-home .atlas-stage').boundingBox();
  const start = { x: stage.x + stage.width * 0.72, y: stage.y + stage.height * 0.42 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x - 90, start.y + 50, { steps: 8 });
  await page.mouse.up();
  const panned = await box();
  expect(zoomed.x - panned.x).toBeGreaterThan(10);
  expect(panned.y - zoomed.y).toBeGreaterThan(10);
  const pannedHeyuan = await heyuan.boundingBox();
  expect(pannedHeyuan.x - zoomedHeyuan.x).toBeCloseTo(panned.x - zoomed.x, 0);
  expect(pannedHeyuan.y - zoomedHeyuan.y).toBeCloseTo(panned.y - zoomed.y, 0);
  await expect(page.locator('#atlas-zoom')).toHaveText('125%');

  await page.getByRole('button', { name: '重置地图视角' }).click();
  await expect(page.locator('#atlas-zoom')).toHaveText('100%');
  const reset = await box();
  expect(reset.x).toBeCloseTo(original.x, 0);
  expect(reset.y).toBeCloseTo(original.y, 0);
  expect(reset.width).toBeCloseTo(original.width, 0);
  const resetHeyuan = await heyuan.boundingBox();
  expect(resetHeyuan.x).toBeCloseTo(initialHeyuan.x, 0);
  expect(resetHeyuan.y).toBeCloseTo(initialHeyuan.y, 0);
  await expect(status).toContainText('100%');

  /* 滚轮缩放：在地图左侧滚动，缩放值偏离 100% 且图面放大，复位后恢复。 */
  await page.mouse.move(stage.x + stage.width * 0.35, stage.y + stage.height * 0.65);
  await page.mouse.wheel(0, -120);
  await expect(page.locator('#atlas-zoom')).not.toHaveText('100%');
  expect((await box()).width).toBeGreaterThan(original.width);
  await page.getByRole('button', { name: '重置地图视角' }).click();
  await expect(page.locator('#atlas-zoom')).toHaveText('100%');
  await pin.press('Enter');
  await expect(page).toHaveURL(/#explore\/guangzhou$/);
  await page.getByRole('button', { name: '地点手记' }).press('Enter');
  await expect(page.locator('#gz-book')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#gz-book')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(pin).toBeFocused();
  await expect(page.locator('#atlas-zoom')).toHaveText('100%');
  await marker(page, '445200').press('Enter');
  await expect(page).toHaveURL(/#explore\/chaoshan$/);
  await expect(page.getByRole('button', { name: '民俗文化' })).toHaveAttribute('data-destination', '#route/route-yingge-before');
});

test('共享 SVG 加载失败仍可选站、打开手记并返回列表', async ({ page }) => {
  await page.route('**/assets/home-provincial-map.svg', route => route.abort());
  await page.goto('/#home');
  const fallback = page.locator('.atlas-fallback');
  await expect(fallback).toBeVisible();
  await expect(page.getByRole('button', { name: '放大地图', includeHidden: true })).toBeDisabled();
  for (const [code, slug] of [['440100', 'guangzhou'], ['445200', 'chaoshan'], ['441600', 'heyuan']]) {
    const station = fallback.locator('.n-marker[data-code="' + code + '"]');
    await expect(station).toBeVisible();
    await station.click();
    await expect(page).toHaveURL(new RegExp('#explore/' + slug + '$'));
    const handle = page.getByRole('button', { name: '地点手记' });
    await handle.click();
    await expect(page.locator('#gz-book')).toBeVisible();
    await page.getByRole('button', { name: '收起', exact: true }).click();
    await expect(handle).toBeFocused();
    await page.getByRole('link', { name: '返回地图' }).click();
    await expect(fallback).toBeVisible();
    await expect(station).toBeFocused();
    await expect(station).toHaveAttribute('aria-current', 'location');
  }
});

test('独立地图复用三维画布，首页和佛山纸面详情不显示三维背景', async ({ page }) => {
  await page.goto('/#atlas');
  const canvas = page.locator('#atlas3d-slot canvas');
  await expect(canvas).toBeVisible({ timeout: 30000 });
  await page.evaluate(() => { window.__paperCanvas = document.querySelector('canvas.atlas3d-canvas'); });
  await page.goto('/#home');
  await expect(paper(page)).toBeVisible();
  await expect(page.locator('canvas.atlas3d-canvas')).not.toBeVisible();
  await page.goto('/#region/region-fs');
  await expect(page.locator('#field-sheet h2')).toHaveText('佛山');
  await expect(page.locator('.atlas3d-host')).toHaveCount(0);
  await page.getByRole('link', { name: /展开完整地图/ }).click();
  await expect(canvas).toBeVisible();
  expect(await canvas.evaluate(element => element === window.__paperCanvas)).toBe(true);
});
