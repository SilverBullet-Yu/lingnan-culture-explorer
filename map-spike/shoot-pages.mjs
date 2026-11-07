import { chromium } from 'playwright';
/* 页面展示体检：整页截图（3D 默认模式，无学习进度），用于逐页找视觉问题 */
const browser = await chromium.launch({ channel: 'msedge', headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pages = [
  ['#home', 'home'],
  ['#region/region-gz', 'region'],
  ['#route/route-food-street', 'route'],
  ['#scene/scene-gz-tea', 'scene'],
  ['#me', 'me'],
  ['#topics', 'topics'],
];
for (const [hash, name] of pages) {
  await page.goto('http://localhost:4173/' + hash, { waitUntil: 'load' });
  await page.waitForFunction('document.documentElement.classList.contains("atlas3d-on")', { timeout: 30000 });
  await page.waitForTimeout(2600);
  await page.screenshot({ path: 'map-spike/page-' + name + '.png', fullPage: true });
  console.log(name, 'ok');
}
await browser.close();
