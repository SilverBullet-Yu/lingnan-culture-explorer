import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

let server, browser, baseURL;
before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('../..', import.meta.url)),
    // 组件用例不需要热更新。配置合并会忽略空值，显式排除所有监听路径。
    server: { host: '127.0.0.1', port: 0, strictPort: true, watch: { ignored: () => true } },
  });
  await server.listen();
  baseURL = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ channel: 'msedge' });
});
after(async () => {
  try { await browser?.close(); } finally { await server?.close(); }
});

const path = '/design-preview/ui-library/';
async function gallery(t, width = 1600) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  t.after(() => page.close());
  const response = await page.goto(baseURL + path);
  assert.equal(response?.status(), 200, '组件预览应由 Vite 提供');
  await page.getByRole('heading', { name: '岭南游纪 UI 组件库', exact: true }).waitFor({ timeout: 3000 });
  return page;
}

test('组件预览加载，样例照片成功解码，样例不调用业务 API', async t => {
  const page = await browser.newPage();
  t.after(() => page.close());
  const errors = [], api = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) api.push(request.url()); });
  const response = await page.goto(baseURL + path);
  assert.equal(response?.status(), 200, '组件预览应由 Vite 提供');
  const image = page.getByRole('img', { name: '广州骑楼廊下示意图' });
  await image.waitFor({ timeout: 3000 });
  assert.ok(await image.evaluate(async el => { await el.decode(); return el.naturalWidth > 0; }));
  assert.deepEqual(errors, []);
  assert.deepEqual(api, []);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
});

test('主次操作与选择行有正确语义，键盘切换保留焦点', async t => {
  const page = await gallery(t);
  const rows = page.getByRole('group', { name: '观察地点样例' });
  const first = rows.getByRole('button', { name: /广州/ });
  const second = rows.getByRole('button', { name: /潮汕/ });
  assert.equal(await first.getAttribute('aria-pressed'), 'true');
  const target = await second.getAttribute('aria-controls');
  assert.ok(target);
  await first.focus();
  await page.keyboard.press('Tab');
  assert.ok(await second.evaluate(el => el === document.activeElement && el.matches(':focus-visible')));
  assert.equal(await second.evaluate(el => getComputedStyle(el).outlineWidth), '2px');
  await page.keyboard.press('Space');
  assert.equal(await first.getAttribute('aria-pressed'), 'false');
  assert.equal(await second.getAttribute('aria-pressed'), 'true');
  assert.match(await page.locator('#' + target).innerText(), /潮汕/);
  assert.ok(await second.evaluate(el => el === document.activeElement));
  assert.equal(await page.getByRole('link', { name: '查看观察样例' }).getAttribute('href'), '#observation');
  assert.ok(await page.getByRole('button', { name: '等待解锁' }).isDisabled());
});

test('折叠说明支持 Escape 并归还焦点，笔记标签和反馈保持可用', async t => {
  const page = await gallery(t);
  const trigger = page.getByText('查看观察线索', { exact: true });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const inner = page.getByRole('link', { name: '查看规则示例' });
  await inner.focus();
  assert.ok(await inner.isVisible());
  await page.keyboard.press('Escape');
  assert.ok(!(await inner.isVisible()));
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
  const note = page.getByRole('textbox', { name: '观察笔记' });
  await note.fill('连续柱廊让行人避雨。');
  await page.getByRole('button', { name: '预览笔记反馈' }).click();
  assert.match(await page.getByRole('status', { name: '笔记反馈' }).textContent(), /不保存/);
  assert.equal(await note.inputValue(), '连续柱廊让行人避雨。');
  const progress = page.getByRole('progressbar', { name: '观察步骤' });
  assert.equal(await progress.evaluate(el => el.value), 1);
  assert.equal(await progress.evaluate(el => el.max), 3);
});

test('组件库在 390px 不横向溢出，纸页内边距与字号按断点回退', async t => {
  const page = await gallery(t, 390);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await page.locator('.ln-ui-folio').first().evaluate(el => getComputedStyle(el).padding), '16px');
  assert.equal(await page.locator('.ln-ui-folio h3').first().evaluate(el => getComputedStyle(el).fontSize), '36px');
});
