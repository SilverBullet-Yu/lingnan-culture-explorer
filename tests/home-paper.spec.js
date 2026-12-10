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
    const subtitle = page.getByText('粤港澳文化地图 ／ 广东 21 市、香港、澳门', { exact: true });
    await expect(heading).toBeInViewport({ ratio: 1 });
    await expect(subtitle).toBeInViewport({ ratio: 1 });
    await expect(paper(page).locator('#hpm-province-rim')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const stage = await page.locator('.immersive-home .atlas-stage').boundingBox();
    const intro = await subtitle.boundingBox();
    expect(stage.y - (intro.y + intro.height)).toBeGreaterThanOrEqual(12);
    const subtitleEnd = await subtitle.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().right;
    });
    expect(subtitleEnd).toBeLessThanOrEqual(width - 16);
  });
}

for (const [width, height] of [[1163, 878], [390, 844]]) {
  test(width + 'px：纸本地图保留全部地名，标签避开分区和两站', async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#home');
    await expect(paper(page)).toBeVisible();
    const labels = paper(page).locator('text[data-city]');
    await expect(labels).toHaveCount(23);
    expect((await labels.allTextContents()).sort()).toEqual(cities.sort());
    await expect(marker(page, '440100')).toBeVisible();
    await expect(marker(page, '445200')).toBeVisible();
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

test('首页和探索地区共用同一省图的几何、分区、描边、比例尺', async ({ page }) => {
  await page.goto('/#regions');
  const source = await page.locator('.regions-map img').getAttribute('src');
  expect(source).toBe('assets/home-provincial-map.svg');
  const sharedAsset = page.waitForResponse(response => new URL(response.url()).pathname.endsWith('/' + source));
  await page.goto('/#home');
  await expect(paper(page)).toBeVisible();
  const svgText = await (await sharedAsset).text();
  const differences = await paper(page).evaluate((svg, sourceText) => {
    const original = new DOMParser().parseFromString(sourceText, 'image/svg+xml');
    return ['defs', '#hpm-zones', '#hpm-province-rim', '#hpm-prefecture-borders', '#hpm-scalebar']
      .filter(selector => !svg.querySelector(selector)?.isEqualNode(original.querySelector(selector)));
  }, svgText);
  expect(differences).toEqual([]);
});

test('缩放、平移与复位实际更新首页纸本地图，选站跟随并可打开手记', async ({ page }) => {
  await page.goto('/?map=svg#home');
  const rim = paper(page).locator('#hpm-province-rim');
  const box = async () => await rim.boundingBox();
  await expect(rim).toBeVisible();
  const original = await box();
  await expect(page.getByRole('button', { name: '视角', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '地图向左旋转' })).toHaveCount(0);
  const pin = marker(page, '440100');
  const dot = pin.locator('.n-pin-dot');
  const x = (await dot.boundingBox()).x;
  await page.getByRole('button', { name: '放大地图' }).click();
  await expect(page.locator('#atlas-zoom')).toHaveText('125%');
  const zoomed = await box();
  expect(zoomed.width).toBeGreaterThan(original.width);
  expect((await dot.boundingBox()).x).not.toBeCloseTo(x);

  /* 拖动起点选在地图右侧海域，避免按住站点标记；拖动后地图左移、缩放不变。 */
  const stage = await page.locator('.immersive-home .atlas-stage').boundingBox();
  const start = { x: stage.x + stage.width * 0.72, y: stage.y + stage.height * 0.42 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 90, start.y + 50, { steps: 8 });
  await page.mouse.up();
  const panned = await box();
  expect(Math.abs(panned.x - zoomed.x)).toBeGreaterThan(10);
  await expect(page.locator('#atlas-zoom')).toHaveText('125%');

  await page.getByRole('button', { name: '重置地图视角' }).click();
  await expect(page.locator('#atlas-zoom')).toHaveText('100%');
  const reset = await box();
  expect(reset.x).toBeCloseTo(original.x, 0);
  expect(reset.width).toBeCloseTo(original.width, 0);

  /* 滚轮缩放：在地图左侧滚动，缩放值偏离 100% 且图面放大，复位后恢复。 */
  await page.mouse.move(stage.x + stage.width * 0.35, stage.y + stage.height * 0.65);
  await page.mouse.wheel(0, -120);
  await expect(page.locator('#atlas-zoom')).not.toHaveText('100%');
  expect((await box()).width).toBeGreaterThan(original.width);
  await page.getByRole('button', { name: '重置地图视角' }).click();
  await expect(page.locator('#atlas-zoom')).toHaveText('100%');
  await pin.press('Enter');
  await expect(page.locator('.n-note')).toBeVisible();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.n-note')).toBeHidden();
  const puning = marker(page, '445200');
  await puning.press('Enter');
  await expect(puning).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.n-note').getByRole('link', { name: '进入潮汕 →', exact: true })).toHaveAttribute('href', '#region/region-cz');
});

test('共享 SVG 加载失败仍可使用原来的选站手记', async ({ page }) => {
  await page.route('**/assets/home-provincial-map.svg', route => route.abort());
  await page.goto('/#home');
  await expect(page.locator('.atlas-fallback')).toBeVisible();
  await expect(page.getByRole('button', { name: '放大地图' })).toBeDisabled();
  for (const code of ['440100', '445200']) {
    const station = marker(page, code);
    await expect(station).toBeVisible();
    await station.click();
    await expect(station).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.n-note')).toBeVisible();
    await page.getByRole('button', { name: '关闭地点手记' }).click();
    await expect(station).toBeFocused();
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
  await expect(page.locator('.gz-paper h1')).toHaveText('佛山文化路线');
  const ambientCanvas = page.locator('.atlas3d-host.is-ambient canvas');
  await expect(ambientCanvas).toBeAttached();
  await expect(ambientCanvas).toBeHidden();
  await page.goto('/#atlas');
  await expect(canvas).toBeVisible();
  expect(await canvas.evaluate(element => element === window.__paperCanvas)).toBe(true);
});
