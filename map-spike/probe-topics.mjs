import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
for (let round = 1; round <= 2; round++) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:4173/#topics', { waitUntil: 'load' });
  await page.waitForFunction('document.documentElement.classList.contains("atlas3d-on")', { timeout: 30000 });
  await page.waitForTimeout(2600);
  const r = await page.evaluate(() => {
    const doc = document.documentElement.scrollHeight;
    let worst = null, worstBottom = 0;
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect();
      const bottom = b.bottom + window.scrollY;
      if (bottom > worstBottom && b.height > 0) { worstBottom = bottom; worst = el.tagName + '.' + (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).toString().split(' ')[0]; }
    }
    return { doc, worst, worstBottom: Math.round(worstBottom) };
  });
  console.log('round', round, JSON.stringify(r));
  await page.close();
}
await browser.close();
