import { chromium } from 'playwright';
/* 方案 5 核验：完成场景 → 城市地块抬高提亮；路线完成 → 光带整条亮起 */
const browser = await chromium.launch({ channel: 'msedge', headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', (e) => console.log('pageerror:', e.message));

async function heights(label) {
  const out = {};
  for (const city of ['广州', '佛山', '潮州', '深圳']) {
    out[city] = await page.evaluate((c) => window.__atlas3dCityHeight ? window.__atlas3dCityHeight(c) : null, city);
  }
  console.log(label, JSON.stringify(out));
  return out;
}

await page.goto('http://localhost:4173/', { waitUntil: 'load' });
await page.waitForFunction('document.documentElement.classList.contains("atlas3d-on")', { timeout: 30000 });
await page.waitForTimeout(2500);
const before = await heights('基线（无进度）');

/* 写入本机进度：广州三个场景完成 + 一条路线完成 */
await page.evaluate(() => {
  localStorage.setItem('lingnan-progress', JSON.stringify({
    'scene-gz-tea': { done: true, at: '2026-11-04T10:00:00.000Z' },
    'scene-gz-arcade': { done: true, at: '2026-11-04T10:05:00.000Z' },
    'scene-gz-bye': { done: true, at: '2026-11-04T10:10:00.000Z' },
    'scene-fs-market': { done: true, at: '2026-11-04T10:15:00.000Z' },
    'scene-cz-gongfu': { done: true, at: '2026-11-04T10:20:00.000Z' }
  }));
  localStorage.setItem('lingnan-route-completed', JSON.stringify({ 'route-food-street': '2026-11-04T10:25:00.000Z' }));
});
await page.reload({ waitUntil: 'load' });
await page.waitForFunction('document.documentElement.classList.contains("atlas3d-on")', { timeout: 30000 });
await page.waitForTimeout(3000);
const after = await heights('有进度（广州3场景+路线完成）');
await page.screenshot({ path: 'map-spike/probe-progress-home.png' });

await page.evaluate(() => { location.hash = '#route/route-food-street'; });
await page.waitForTimeout(3000);
console.log('光带状态 =', await page.evaluate('window.__atlas3dRouteGlow ? window.__atlas3dRouteGlow() : null'));
const slot = page.locator('#atlas3d-route-slot');
if (await slot.count()) {
  await slot.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: 'map-spike/probe-progress-route.png' });
}
console.log('广州抬高 =', after['广州'], '（基线', before['广州'], '）');
await browser.close();
