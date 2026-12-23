import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'msedge' });
});
after(async () => browser?.close());

// 只向浏览器提供正在测试的组件和照片，避免依赖独立样稿与开发服务。
async function gallery(t, width = 1600) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  t.after(() => page.close());
  const errors = [], api = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) api.push(request.url()); });
  t.after(() => {
    assert.deepEqual(errors, []);
    assert.deepEqual(api, []);
  });
  const origin = 'http://components.test';
  await page.route(origin + '/', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><body class="ln-ui"></body></html>',
  }));
  for (const file of ['ui/components.js', 'ui/components.css', 'public/assets/gz-arcade.png']) {
    const path = fileURLToPath(new URL('../../' + file, import.meta.url));
    await page.route(origin + '/' + file, route => route.fulfill({ path }));
  }
  await page.goto(origin + '/');
  await page.addStyleTag({ url: '/ui/components.css' });
  await page.evaluate(async () => {
    const ui = await import('/ui/components.js');
    const paper = ui.folio({ title: '建筑与街巷' });
    paper.id = 'observation';
    const place = document.createElement('p');
    place.id = 'place';
    place.textContent = '广州';
    const choice = ui.choiceGroup({
      label: '观察地点样例', controls: place.id,
      items: [{ id: '广州', title: '广州' }, { id: '潮汕', title: '潮汕' }],
      onChange: id => { place.textContent = id; },
    });
    const hint = ui.disclosure({ label: '查看观察线索' });
    hint.content.append(ui.action({ label: '查看规则示例', href: '#observation' }));
    const note = ui.noteField({ label: '观察笔记' });
    const check = ui.action({ label: '预览笔记反馈' });
    const status = ui.feedback({ label: '笔记反馈' });
    check.onclick = () => { status.textContent = note.input.value ? '仅预览，不保存' : '请填写观察'; };
    paper.append(choice, place, hint.node, note.node, check, status,
      ui.progress({ label: '观察步骤', value: 1, max: 3 }),
      ui.photo({ src: '/public/assets/gz-arcade.png', alt: '广州骑楼廊下示意图' }));
    document.body.append(ui.action({ label: '查看观察样例', href: '#observation' }),
      ui.action({ label: '等待解锁', disabled: true }), paper);
  });
  return page;
}

test('观察图片成功解码，组件不调用业务接口或写入学习数据', async t => {
  const page = await gallery(t);
  const image = page.getByRole('img', { name: '广州骑楼廊下示意图' });
  await image.waitFor({ timeout: 3000 });
  assert.ok(await image.evaluate(async el => { await el.decode(); return el.naturalWidth > 0; }));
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

test('组件库在笔记本窗口不横向溢出，纸页内边距与字号符合桌面规范', async t => {
  const page = await gallery(t, 1200);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await page.locator('.ln-ui-folio').first().evaluate(el => getComputedStyle(el).padding), '24px');
  assert.equal(await page.locator('.ln-ui-folio h3').first().evaluate(el => getComputedStyle(el).fontSize), '36px');
});
