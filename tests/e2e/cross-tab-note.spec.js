import { test, expect } from '@playwright/test';

const scene = '/?map=svg#scene/scene-cz-yingge-legacy';
const route = '/?map=svg#route/route-yingge-before';
const fav = '[data-fav="scene-cz-yingge-legacy"]';

async function openSceneNote(page) {
  await page.locator('[data-study-open="understanding"]').click();
  await page.locator('[data-study-page="note"]').click();
  await expect(page.locator('#note-text')).toBeVisible();
}

test('笔记拒写后保留草稿，收藏不代为提交失败笔记', async ({ page }) => {
  await page.goto(scene);
  await openSceneNote(page);
  const input = page.locator('#note-text');
  const save = page.locator('[data-note]');
  await input.fill('原稿');
  await save.click();
  await expect(save).toHaveText('更新笔记');

  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'lingnan-notes') {
        Storage.prototype.setItem = write;
        throw new Error('模拟笔记拒写');
      }
      return write.call(this, key, value);
    };
  });
  await input.fill('未提交的修改');
  await save.click();
  await expect(page.locator('.journal-note')).toContainText('本机存储不可用');
  await expect(input).toHaveValue('未提交的修改');

  const favorite = page.locator(fav);
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await expect(input).toHaveValue('未提交的修改');
  await page.goto('/?map=svg#me');
  await expect(page.getByText('原稿', { exact: true })).toBeVisible();
  await expect(page.getByText('未提交的修改', { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('原稿', { exact: true })).toBeVisible();
  await expect(page.getByText('未提交的修改', { exact: true })).toHaveCount(0);
});

test('收藏只更新收藏和足迹，不覆盖其他页面刚保存的笔记', async ({ page }) => {
  await page.goto(scene);
  await openSceneNote(page);
  const favorite = page.locator(fav);
  await expect(favorite).toBeVisible();
  const result = await favorite.evaluate(button => {
    // 模拟另一页已写入存储，而本页尚未处理存储事件的时序。
    const note = JSON.stringify({ other: { text: '其他页面的新笔记' } });
    localStorage.setItem('lingnan-notes', note);
    const write = Storage.prototype.setItem;
    const keys = [];
    Storage.prototype.setItem = function (key, value) {
      keys.push(key);
      return write.call(this, key, value);
    };
    try {
      button.click();
      return { keys, kept: localStorage.getItem('lingnan-notes') === note };
    } finally {
      Storage.prototype.setItem = write;
    }
  });
  expect(result).toEqual({ keys: ['lingnan-favorites', 'lingnan-trace'], kept: true });
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
});

async function tabs(page, context, path) {
  await page.goto(path);
  const peer = await context.newPage();
  await peer.goto(scene);
  await openSceneNote(peer);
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
  await page.locator('[data-study-open="understanding"]').click();
  await page.locator('[data-study-page="note"]').click();
  const input = page.locator('#note-text');
  await draft(input);
  await peer.locator('[data-study-page="sound"]').click();
  await expect(peer.locator('#phrase-lang')).toBeVisible();
  // 同一轮连续写两个键，第二条事件仍须更新已显示的收藏按钮。
  await peer.evaluate(selector => {
    document.querySelector('#phrase-lang').click();
    document.querySelector('[data-study-page="note"]').click();
    document.querySelector(selector).click();
  }, fav);
  await expect(page.locator('.phrase-meaning')).toContainText('Meaning (EN)');
  await expect(page.locator(fav)).toContainText('已收藏');
  await expectDraft(input);

  // 切离跟读会主动停录。录音期间由另一页改动收藏与释义。
  await page.locator('[data-study-page="sound"]').click();
  const rec = page.locator('[data-rec-act="toggle"]');
  await rec.click();
  await expect(rec).toContainText('停止录音');
  await peer.locator(fav).click();
  await peer.locator('[data-study-page="sound"]').click();
  await peer.locator('#phrase-lang').click();
  await expect(page.locator(fav)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.phrase-meaning')).toContainText('普通话释义');
  await expect(rec).toContainText('停止录音');
  await rec.click();
  await expect(page.locator('#rec-result')).toBeVisible();
  await page.locator('[data-study-page="note"]').click();
  await expect(input).toHaveValue('本页未保存');
});

test('路线草稿不被另一页保存场景笔记覆盖；全清后不能复活', async ({ page, context }) => {
  const peer = await tabs(page, context, route);
  await page.locator('[data-trip-open="notes"]').click();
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
  await peer.locator('#clear-all').click();
  await peer.getByRole('dialog').getByRole('button', { name: '清除记录' }).click();
  await expect(input).toHaveValue('');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('[data-trip-open="notes"]').click();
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
  await expect(page.locator('.guide-stats [data-fav-count]')).toHaveText('1');
  await expectDraft(input);
  await peer.locator('#note-text').fill('远端定稿');
  await peer.locator('[data-note]').click();
  await expect(input).toHaveValue('远端定稿');
  await page.locator('[data-note-save]').click();
  await expect(page.getByText('远端定稿', { exact: true })).toBeVisible();
});
