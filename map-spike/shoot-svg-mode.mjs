import { chromium } from 'playwright';
/* 二维降级模式（?map=svg）对照截图：图例改横排后 SVG 地图也应是同一版式 */
const browser = await chromium.launch({ channel: 'msedge', headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://localhost:4173/?map=svg', { waitUntil: 'load' });
await page.waitForTimeout(2500);
await page.screenshot({ path: 'map-spike/shot-prod-svgmode.png' });
console.log('canvas 数 =', await page.locator('canvas.atlas3d-canvas').count());
console.log('3D 层 =', await page.evaluate('document.documentElement.className'));
await browser.close();
