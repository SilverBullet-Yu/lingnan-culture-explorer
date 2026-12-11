import { test, expect } from '@playwright/test';

const scene = '/?map=svg#scene/scene-cz-yingge-legacy';
const route = '/?map=svg#route/route-yingge-before';
const fav = '[data-fav="scene-cz-yingge-legacy"]';

async function tabs(page, context, path) {
  await page.goto(path);
  const peer = await context.newPage();
  await peer.goto(scene);
  await expect(peer.locator('#phrase-lang')).toBeVisible();
  return peer;
}

async function draft(input) {
  await input.fill('本页未保存');
  await input.evaluate(el => el.setSelectionRange(1, 3));
}
async function expectDraft(input) {
  await expect(input).toHaveValue('本页未保存');
  await expect(input).toBeFocused();
  expect(await input.evaluate(el => [el.selectionStart, el.selectionEnd])).toEqual([1, 3]);
}

test('跨页释义和收藏同步，不打断场景草稿、焦点或跟读录音', async ({ page, context }) => {
  const peer = await tabs(page, context, scene);
  const rec = page.locator('[data-rec-act="toggle"]');
  await rec.click();
  await expect(rec).toContainText('停止录音');
  const input = page.locator('#note-text');
  await draft(input);
  // 同一轮连续写两个键：第一条事件重读状态后，第二条仍须同步可见按钮。
  await peer.evaluate(selector => {
    document.querySelector('#phrase-lang').click();
    document.querySelector(selector).click();
  }, fav);
  await expect(page.locator('.phrase-meaning')).toContainText('Meaning (EN)');
  await expect(page.locator(fav)).toContainText('已收藏');
  await expectDraft(input);
  await expect(rec).toContainText('停止录音');
  await rec.click();
  await expect(page.locator('#rec-result')).toBeVisible();
});

test('路线草稿不被另一页保存场景笔记覆盖；全清后不能复活', async ({ page, context }) => {
  const peer = await tabs(page, context, route);
  const input = page.locator('#note-text');
  await draft(input);
  // 等浏览器送达真实 storage 事件，再断言未显示在本路线的远端笔记。
  await page.evaluate(() => { window.noteEvent = new Promise(resolve => window.addEventListener('storage', function seen(e) {
    if (e.key === 'lingnan-notes') { window.removeEventListener('storage', seen); resolve(true); }
  })); });
  await peer.locator('#note-text').fill('远端场景');
  await peer.locator('[data-note]').click();
  await page.evaluate(() => window.noteEvent);
  await expectDraft(input);
  await page.locator('[data-note]').click();
  await expect.poll(() => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('lingnan-notes'))).length)).toBe(2);
  await draft(input);
  await peer.goto('/?map=svg#me');
  peer.once('dialog', dialog => dialog.accept());
  await peer.locator('#clear-all').click();
  await expect(input).toHaveValue('');
  await page.locator('[data-note]').click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-notes')))).toEqual({});
});

test('我的探索：收藏同步保留编辑草稿，同一笔记远端保存则采用新版', async ({ page, context }) => {
  const peer = await tabs(page, context, scene);
  await peer.locator('#note-text').fill('初稿');
  await peer.locator('[data-note]').click();
  await page.goto('/?map=svg#me');
  await page.locator('[data-note-edit]').click();
  const input = page.locator('#edit-note-text');
  await draft(input);
  await peer.locator(fav).click();
  await expect(page.locator('#fav-count')).toHaveText('1');
  await expectDraft(input);
  await peer.locator('#note-text').fill('远端定稿');
  await peer.locator('[data-note]').click();
  await expect(input).toHaveValue('远端定稿');
  await page.locator('[data-note-save]').click();
  await expect(page.getByText('远端定稿', { exact: true })).toBeVisible();
});
