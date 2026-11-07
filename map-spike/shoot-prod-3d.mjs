import { chromium } from 'playwright';

/* 成品（原型/ 生产构建）里的三维地图证据截图：
   首页总览 → 悬停广州出贴纸卡 → 切到地区页（镜头俯冲）→ 切到路线页（光带）→ 场景页。
   需先起生产预览：npm run preview -- --port 4173 --strictPort */
const browser = await chromium.launch({
  channel: 'msedge', headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

await page.goto('http://localhost:4173/', { waitUntil: 'load' });
await page.waitForFunction('document.documentElement.classList.contains("atlas3d-on")', { timeout: 30000 });
await page.waitForTimeout(2500);
console.log('首页 3D 层 =', await page.evaluate('document.documentElement.className'));
console.log('canvas 数 =', await page.locator('canvas.atlas3d-canvas').count());
await page.screenshot({ path: 'map-spike/shot-prod-home.png' });
await page.locator('#replica-map').scrollIntoViewIfNeeded();
await page.waitForTimeout(900);
await page.screenshot({ path: 'map-spike/shot-prod-map.png' });

/* 悬停广州 → 贴纸卡 */
const gz = await page.evaluate(() => window.__atlas3dProject ? window.__atlas3dProject('广州') : null);
if (gz) {
  await page.mouse.move(gz[0], gz[1], { steps: 10 });
  await page.waitForTimeout(800);
  console.log('hover 提示 =', (await page.textContent('#atlas-hover-label')).trim());
  await page.screenshot({ path: 'map-spike/shot-prod-hover.png' });
}

/* 切路由：镜头应俯冲到对应地点 */
for (const [hash, name] of [['#region/region-gz', 'region'], ['#route/route-food-street', 'route'], ['#scene/scene-gz-tea', 'scene']]) {
  await page.goto('http://localhost:4173/' + hash, { waitUntil: 'load' });
  await page.waitForTimeout(2600);
  await page.screenshot({ path: 'map-spike/shot-prod-' + name + '.png' });
  console.log(name, '位姿 =', await page.evaluate('window.__atlas3dInfo ? window.__atlas3dInfo() : "(未暴露)"'));
  if (name === 'route') {
    const slot = page.locator('#atlas3d-route-slot');
    if (await slot.count()) {
      await slot.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1600);
      await page.screenshot({ path: 'map-spike/shot-prod-routemap.png' });
      console.log('route map slot 已截');
    }
  }
}

if (errors.length) console.log('console errors =', errors.slice(0, 6));
else console.log('console errors = 无');
await browser.close();
