import { chromium } from 'playwright';

/* 阶段0 · B1（Three.js WebGPU）证据截图：默认俯视 / 悬停出贴纸卡 / 倾斜立体 / 拉近俯视
   需先起静态服务器：python -m http.server 8899（根目录 = 原型/） */
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

await page.goto('http://localhost:8899/map-spike/spike-b1.html', { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 30000 });
await page.waitForTimeout(2500);

console.log('backend =', await page.evaluate('window.__spike.backend'));
console.log('stats   =', JSON.stringify(await page.evaluate('window.__spike.stats()')));
console.log('status  =', (await page.textContent('#status')).trim());
await page.screenshot({ path: 'map-spike/shot-b1.png' });

/* 悬停广州 → 应出虾饺卡 */
const guangzhou = await page.evaluate('window.__spike.projectCity("广州")');
if (guangzhou) {
  await page.mouse.move(guangzhou[0], guangzhou[1], { steps: 8 });
  await page.waitForTimeout(700);
  console.log('hoverName after hover =', await page.evaluate('window.__spike.hoverName()'));
  console.log('hoverDbg =', JSON.stringify(await page.evaluate('window.__hoverDbg')));
  await page.screenshot({ path: 'map-spike/shot-b1-hover.png' });
  await page.mouse.move(20, 20, { steps: 4 });
  await page.waitForTimeout(500);
  console.log('hoverName after leave =', await page.evaluate('window.__spike.hoverName()'));
} else {
  console.log('projectCity 不可用，跳过悬停测试');
}

/* 倾斜立体视角 */
await page.evaluate('window.__spike.setView(34, 18, 92)');
await page.waitForTimeout(1600);
await page.screenshot({ path: 'map-spike/shot-b1-tilt.png' });

/* 拉近俯视：看托盘、小岛平铺、标签字号 */
await page.evaluate('window.__spike.setView(84, 0, 62)');
await page.waitForTimeout(1800);
await page.screenshot({ path: 'map-spike/shot-b1-zoom.png' });

/* 程序化取一个城市锚点坐标（供标签自检） */
console.log('labels count =', (await page.evaluate('window.__spike.labels()')).length);

if (errors.length) console.log('console errors =', errors.slice(0, 8));
else console.log('console errors = 无');

await browser.close();
