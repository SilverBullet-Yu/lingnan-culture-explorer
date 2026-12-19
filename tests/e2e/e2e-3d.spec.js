/* 独立地图弹窗按需挂载三维画布，纸页与学习场景不使用三维底图。
   在完成功能操作后检查实际渲染状态，兼容本机不同图形后端。 */
import { test, expect } from '@playwright/test';

const APP = '/';
const ATLAS = APP + '#atlas';

/* 等三维层就绪：根类标记出现 + 至少渲染过一帧 */
async function wait3D(page) {
  await page.waitForFunction(
    () => document.documentElement.classList.contains('atlas3d-on'),
    null,
    { timeout: 30000 },
  );
  await page.waitForFunction(
    () => !!window.__atlas3dInfo && window.__atlas3dInfo().frames > 0,
    null,
    { timeout: 30000 },
  );
}

function info(page) {
  return page.evaluate(() => window.__atlas3dInfo());
}

test('完整地图页默认三维：根类标记、画布唯一、已出帧，SVG 地图保留但隐藏', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto(ATLAS);
  await wait3D(page);
  const state = await info(page);
  expect(state.mode).toBe('3d');
  expect(typeof state.backend).toBe('string');
  expect(state.backend.length).toBeGreaterThan(0);   /* 后端随本机图形栈而变 */
  expect(state.pose).toBe('home');
  expect(state.frames).toBeGreaterThan(0);
  expect(await page.locator('canvas.atlas3d-canvas').count()).toBe(1);
  /* SVG 降级地图仍在 DOM 里（路径保留），但三维模式下被 CSS 隐藏 */
  expect(await page.locator('#replica-map path').count()).toBeGreaterThan(50);
  await expect(page.locator('#replica-map path').first()).toBeAttached();
  await expect(page.locator('#replica-map svg.atlas-svg')).not.toBeVisible();
  await expect(page.locator('#replica-map path.atlas-surface').first()).not.toBeVisible();
});

test('?map=svg 强制降级：不建三维层、不请求额外脚本，SVG 地图可见', async ({ page }) => {
  test.setTimeout(90000);
  const scriptUrls = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (request.resourceType() === 'script' || /\.m?js$/.test(url.pathname)) scriptUrls.push(url.href);
  });
  await page.goto('/?map=svg#atlas');
  await expect(page.locator('#replica-map path').first()).toBeAttached();
  expect(
    await page.evaluate(() => document.documentElement.classList.contains('atlas3d-on')),
    '降级模式不应有 atlas3d-on 标记',
  ).toBe(false);
  expect(await page.locator('canvas.atlas3d-canvas').count()).toBe(0);
  const entryUrls = await page.locator('script[type="module"][src]').evaluateAll((scripts) =>
    scripts.map((script) => new URL(script.src, location.href).href).filter((url) => !url.includes('/@vite/client')),
  );
  expect(entryUrls).toHaveLength(1);
  const threeScripts = scriptUrls.filter((url) => url.includes('/assets/index-'));
  expect(threeScripts, 'SVG 降级模式不应请求包含 Three.js 实现的独立构建 chunk').toEqual([]);
  /* SVG 地图本体可见（defs 里的纹样路径不算渲染内容，用地区面路径判定） */
  await expect(page.locator('#replica-map svg.atlas-svg')).toBeVisible();
  await expect(page.locator('#replica-map path.atlas-surface').first()).toBeVisible();
});

test('完整地图之外的地区、路线、场景和个人页均显示对应标题，不挂三维底图', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto(ATLAS);
  await wait3D(page);
  for (const [hash, selector, title] of [
    ['#region/region-cz', '#field-sheet h2', '潮汕'],
    ['#route/route-yingge-before', '.trip-main h1', '英歌上场前'],
    ['#scene/scene-cz-yingge-role', '.yg-prompt h1', '角色与装备'],
    ['#me', '#regions-heading', '我的探索'],
  ]) {
    await page.goto(APP + hash);
    await expect(page.locator(selector)).toHaveText(title);
    await expect(page.locator(selector)).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(title));
    await expect(page.locator('.atlas3d-host, canvas.atlas3d-canvas')).toHaveCount(0);
  }
});
test('悬停拾取：按城市锚点移动指针，命中地市并更新提示条', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto(ATLAS);
  await wait3D(page);
  /* 先把地图舞台滚进视口，再取锚点页面坐标（坐标随滚动位置变化） */
  await page.locator('#replica-map').waitFor({ state: 'attached' });
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#replica-map').getBoundingClientRect().top + window.scrollY - 120));
  const point = await page.evaluate(() => window.__atlas3dProject('广州'));
  expect(point, '应能投影广州的城市锚点').not.toBeNull();
  await page.mouse.move(point[0], point[1]);
  await expect
    .poll(async () => (await info(page)).hover, { timeout: 15000, message: '指针应拾取到广州' })
    .toBe('广州');
  await expect(page.locator('#atlas-hover-label')).toHaveText('广州 · 进入学习');

  for (const [name, label, href] of [['深圳', '仅地图展示', null], ['佛山', '地区简介', '#region/region-fs']]) {
    const city = await page.evaluate((n) => window.__atlas3dProject(n), name);
    expect(city).not.toBeNull();
    await page.mouse.move(city[0], city[1]);
    await expect(page.locator('#atlas-hover-label')).toHaveText(`${name} · ${label}`);
    const before = await page.evaluate(() => location.hash);
    await page.mouse.click(city[0], city[1]);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe(href ?? before);
  }
});

test('三维地图左键拖动不应触发地市导航', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto(ATLAS);
  await wait3D(page);
  await page.locator('#replica-map').scrollIntoViewIfNeeded();
  const point = await page.evaluate(() => window.__atlas3dProject('广州'));
  expect(point, '应能投影广州的城市锚点').not.toBeNull();

  const initialHash = await page.evaluate(() => location.hash);
  await page.mouse.move(point[0], point[1]);
  await page.mouse.down();
  await page.mouse.move(point[0] + 24, point[1], { steps: 4 });
  await page.mouse.move(point[0], point[1], { steps: 4 });
  await page.mouse.up();

  await expect.poll(() => page.evaluate(() => location.hash)).toBe(initialHash);

  await page.mouse.click(point[0], point[1]);
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#region/region-gz');
});

test('收起完整地图后卸下画布，从原地区再次展开时复用并继续渲染', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/#region/region-cz');
  const trigger = page.getByRole('link', { name: /展开完整地图/ });
  const canvas = page.locator('#atlas3d-slot .atlas3d-host.is-stage canvas.atlas3d-canvas');
  await trigger.click();
  await wait3D(page);
  await expect(canvas).toBeVisible();
  const before = await canvas.elementHandle();
  await page.getByRole('button', { name: /收起地图/ }).click();
  await expect(page).toHaveURL(/#region\/region-cz$/);
  await expect(trigger).toBeFocused();
  await expect(page.locator('.atlas3d-host')).toHaveCount(0);
  const frames = (await info(page)).frames;
  await trigger.click();
  await expect(canvas).toBeVisible();
  await expect(page.locator('canvas.atlas3d-canvas')).toHaveCount(1);
  expect(await canvas.evaluate((node, previous) => node === previous, before)).toBe(true);
  await expect.poll(async () => (await info(page)).frames).toBeGreaterThan(frames);
  expect((await info(page)).pose).toBe('home');
});
test('减少动效时三维视角重置立即到位，无过渡帧', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/#regions');
  await page.locator('#motion').click();
  await expect(page.locator('#motion')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: /展开完整地图/ }).click();
  await wait3D(page);
  await expect(page.locator('body')).toHaveClass(/reduced-motion/);
  const initial = await info(page);
  await page.getByRole('button', { name: '放大地图' }).click();
  await page.locator('[data-map-action="tilt"]').click();
  await expect.poll(async () => (await info(page)).elev, { timeout: 15000 }).toBeLessThan(50);
  expect((await info(page)).radius).toBeLessThan(initial.radius);
  // 在重置按钮的处理程序结束时同步取样，捕获第一帧之前的实际位姿。
  const reset = page.getByRole('button', { name: '重置地图视角' });
  await reset.evaluate(button => {
    button.addEventListener('click', () => { window.__resetPose = window.__atlas3dInfo(); }, { once: true });
  });
  await reset.click();
  const first = await page.evaluate(() => window.__resetPose);
  expect(first.elev).toBe(initial.elev);
  expect(first.radius).toBe(initial.radius);
  expect(first.target).toEqual(initial.target);
  await expect.poll(async () => (await info(page)).frames).toBeGreaterThan(first.frames);
  expect((await info(page)).radius).toBe(first.radius);
  await expect(page.locator('#atlas-zoom')).toHaveText('100%');
});

test('进度同步：完成三站后城市地块抬高，行程中可查三站任务成果', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto(ATLAS);
  await wait3D(page);
  /* 基线：没探索过的城市地块高度为 1 */
  expect(await page.evaluate(() => window.__atlas3dCityHeight('潮州'))).toBeCloseTo(1, 2);

  /* 写入本机进度：潮汕图文三站完成 + 一条路线完成（不新增存储键，读现有 localStorage） */
  await page.evaluate(() => {
    localStorage.setItem('lingnan-progress', JSON.stringify({
      'scene-cz-yingge-role': { done: true, at: '2026-11-04T10:05:00.000Z' },
      'scene-cz-yingge-team': { done: true, at: '2026-11-04T10:10:00.000Z' },
      'scene-cz-yingge-legacy': { done: true, at: '2026-11-04T10:15:00.000Z' },
    }));
    localStorage.setItem('lingnan-task-results', JSON.stringify({
      'task-cz-1': { answer: 0 }, 'task-cz-2': { answer: 0 }, 'task-cz-3': { answer: 0 },
    }));
    localStorage.setItem('lingnan-route-completed', JSON.stringify({ 'route-yingge-before': '2026-11-04T10:25:00.000Z' }));
  });
  await page.reload({ waitUntil: 'load' });
  await wait3D(page);
  /* 等抬高动画收敛 */
  await page.waitForFunction(
    () => {
      const h = window.__atlas3dCityHeight && window.__atlas3dCityHeight('潮州');
      return h !== null && h > 1.3;
    },
    null,
    { timeout: 15000 },
  );
  expect(await page.evaluate(() => window.__atlas3dCityHeight('潮州'))).toBeGreaterThan(1.3);
  expect(await page.evaluate(() => window.__atlas3dCityHeight('广州'))).toBeCloseTo(1, 2);
  /* 没去过的城市不受影响 */
  expect(await page.evaluate(() => window.__atlas3dCityHeight('深圳'))).toBeCloseTo(1, 2);

  await page.goto('/#route/route-yingge-before');
  await expect(page.locator('[data-trip-count]')).toHaveText('3 / 3');
  await expect(page.locator('[data-route-next]')).toHaveText('查看探索成果');
  await page.getByRole('button', { name: '学习手记' }).click();
  await expect(page.getByRole('dialog').locator('[data-route-task] .step.done')).toHaveCount(3);
});
