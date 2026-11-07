import { chromium } from 'playwright';

/* 城市名标签自检（B1 / Three.js）：默认视角 + 拉近视角下，每个标签包围盒「中心+4 角」
   逐点用页面内的射线拾取管线判定落区——陆地标签应全部落在自身领地；
   澳门按设计引出海上=例外。附带字号随缩放同步放大断言。
   需先起静态服务器：python -m http.server 8899（根目录 = 原型/） */
const browser = await chromium.launch({
  channel: 'msedge', headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
await page.goto('http://localhost:8899/map-spike/spike-b1.html', { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 30000 });
await page.waitForTimeout(2500);

async function check5(tag) {
  const labels = await page.evaluate(() => window.__spike.labels());
  const rows = [];
  for (const L of labels) {
    const r = L.page;
    const pts = [['中心', (r.left + r.right) / 2, (r.top + r.bottom) / 2],
                 ['左上', r.left, r.top], ['右上', r.right, r.top],
                 ['左下', r.left, r.bottom], ['右下', r.right, r.bottom]];
    const hits = {};
    for (const [k, x, y] of pts) {
      const name = await page.evaluate(([px, py]) => window.__spike.pickAt(px, py), [x, y]);
      hits[k] = name || '(海面)';
    }
    const corners = [hits['左上'], hits['右上'], hits['左下'], hits['右下']].join('/');
    if (L.name === '澳门') {
      rows.push({ 视角: tag, 标签: L.name, 字号: L.fs, 中心: hits['中心'], 四角: corners, 判定: 'ok(设计:引出海上)' });
      continue;
    }
    const bad = Object.entries(hits).filter(([, v]) => v !== L.name).map(([k, v]) => k + '→' + v);
    rows.push({ 视角: tag, 标签: L.name, 字号: L.fs, 中心: hits['中心'], 四角: corners,
      判定: bad.length ? '压界:' + bad.join(',') : 'ok' });
  }
  console.table(rows);
  return rows;
}

const rows1 = await check5('默认');
const fails1 = rows1.filter((r) => r.判定.startsWith('压界')).map((r) => r.标签);
const ok1 = rows1.filter((r) => r.判定 === 'ok').length;
console.log('默认视角落区：', fails1.length ? '未全过 → ' + fails1.join(',') : `已检 ${ok1} 个全过（澳门引出为设计例外）`);

await page.evaluate('window.__spike.setView(84, 0, 62)');
await page.waitForTimeout(2200);
const rows2 = await check5('拉近62');
const fs2 = rows2.length ? rows2[0].字号 : 0;
console.log('字号自适应：默认 9px → 拉近 ' + fs2 + 'px（期望 >10）', fs2 > 10 ? '✓' : '✗ 未生效');
await browser.close();
