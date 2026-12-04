/* 岭南漫游图文回归：西关生活手记两站两题，英歌上场前三站三题。
   覆盖场景三项完成门槛、文字稿降级、状态持久、路线完成与撤销、潮汕主应用入口。
   英歌 iframe 子应用的独立回归见 tests-yingge/。 */
import { test, expect } from '@playwright/test';

const APP = '/?map=svg';
const PROGRESS = 'lingnan-progress';
const STEPS = 'lingnan-scene-steps';
const RESULTS = 'lingnan-task-results';
const ROUTE_DONE = 'lingnan-route-completed';
const NOTES = 'lingnan-notes';
const FAVORITES = 'lingnan-favorites';

async function ls(page, key) {
  return page.evaluate((k) => localStorage.getItem(k), key);
}
async function jsonKey(page, key) {
  const raw = await ls(page, key);
  return raw ? JSON.parse(raw) : null;
}
function acceptDialogs(page) {
  page.on('dialog', (d) => d.accept());
}
async function readAndUnderstand(page, sceneId) {
  await page.goto(APP + '#scene/' + sceneId);
  const choice = page.locator('#scene-interaction [data-understanding]').first();
  await expect(choice).toBeVisible();
  await choice.click();
  const submit = page.locator('[data-understanding-submit="' + sceneId + '"]');
  if (await submit.isEnabled()) await submit.click();
  await expect.poll(async () => {
    const steps = await jsonKey(page, STEPS);
    return steps?.[sceneId]?.interaction === true;
  }).toBeTruthy();
}
async function completeByFallback(page, sceneId) {
  await readAndUnderstand(page, sceneId);
  await expect.poll(async () => {
    const progress = await jsonKey(page, PROGRESS);
    return Boolean(progress?.[sceneId]);
  }).toBeTruthy();
}
async function submitTask(page, sceneId) {
  await page.goto(APP + '#scene/' + sceneId);
  await page.locator('#task-card .option').first().click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toBeVisible();
}

const mapRegionLinks = {
  440100: '#region/region-gz',
  440500: '#region/region-cz', 441500: '#region/region-cz', 445100: '#region/region-cz', 445200: '#region/region-cz',
  440600: '#region/region-fs', 441400: '#region/region-mz', 810000: '#region/region-hk', 820000: '#region/region-mo',
};

async function expectSvgEntries(page) {
  const areas = page.locator('.atlas-svg .atlas-region');
  await expect(areas).toHaveCount(23);
  const entries = await areas.evaluateAll((nodes) => Object.fromEntries(nodes.filter((node) => node.hasAttribute('href'))
    .map((node) => [node.getAttribute('data-adcode'), node.getAttribute('href')])));
  expect(entries).toEqual(mapRegionLinks);
  const displayOnly = page.locator('.atlas-svg [data-adcode="440300"]');
  await expect(displayOnly).toHaveAttribute('aria-label', /仅地图展示/);
  expect(await displayOnly.getAttribute('tabindex')).toBeNull();
}

test('完整地图 SVG 首次进入与旋转保留全部地块，只提供指定地区入口', async ({ page }) => {
  await page.goto(APP + '#atlas');
  await expect(page.locator('#app')).toHaveAttribute('aria-busy', 'false');
  await expect(page.locator('.atlas-eyebrow')).toHaveText('岭南游纪 · 山海之间');
  await expectSvgEntries(page);
  const before = await page.locator('.atlas-surface').first().getAttribute('d');
  await page.locator('[data-map-action="rotate-right"]').click();
  await expect(page.locator('.atlas-surface').first()).not.toHaveAttribute('d', before);
  await expectSvgEntries(page);
});

test('地图图例区分学习与简介，文化圈入口不冒充地区学习', async ({ page }) => {
  await page.goto(APP + '#atlas');
  const legend = page.locator('.replica-legend');
  for (const href of new Set(Object.values(mapRegionLinks))) {
    const kind = /-(gz|cz)$/.test(href) ? '进入学习' : '地区简介';
    await expect(legend.locator(`a[href="${href}"]`)).toContainText(kind);
  }
  await expect(legend.locator('a[href^="#culture/"]')).toHaveCount(3);
  for (const link of await legend.locator('a[href^="#culture/"]').all()) {
    await expect(link).toContainText('文化介绍');
  }
  const legendRows = await legend.locator('.replica-legend-row').evaluateAll((nodes) =>
    nodes.map((node) => [node.getAttribute('href'), node.textContent]));

  await page.addInitScript(() => {
    const create = document.createElementNS.bind(document);
    document.createElementNS = (namespace, tag, ...options) => {
      if (namespace === 'http://www.w3.org/2000/svg' && tag === 'svg') throw new Error('模拟地图 SVG 初始化失败');
      return create(namespace, tag, ...options);
    };
  });
  await page.reload();
  const fallback = page.locator('.atlas-fallback');
  await expect(fallback).toBeVisible();
  const fallbackRows = await fallback.locator('.replica-legend-row').evaluateAll((nodes) =>
    nodes.map((node) => [node.getAttribute('href'), node.textContent]));
  expect(fallbackRows).toEqual(legendRows);
});

test('首屏与地区边界：广州、潮汕开放，其余四地未开放', async ({ page }) => {
  await page.goto(APP);
  await expect(page.locator('.brand')).toContainText('岭南');
  await expect(page.locator('.immersive-home .home-paper-map text[data-city]')).toHaveCount(23);
  await page.goto(APP + '#regions');
  const index = page.getByRole('group', { name: '地区索引' });
  await expect(index.getByRole('button')).toHaveCount(6);
  await expect(index.getByRole('button', { name: /可看简介/ })).toHaveCount(4);
  await expect(index.getByRole('button', { name: /已开放/ })).toHaveCount(2);
  await page.goto(APP + '#region/region-cz');
  await expect(page.locator('h1')).toContainText('潮汕');
  await expect(page.locator('.region-status')).toHaveCount(0);
  await expect(page.locator('a[href^="#route/"]')).toHaveCount(1);
  await expect(page.getByText('英歌上场前', { exact: true })).toBeVisible();
});

test('图文路线详情：广州两站两题、英歌三站三题', async ({ page }) => {
  for (const [routeId, name, count] of [['route-gz-city-life', '西关生活手记', 2], ['route-yingge-before', '英歌上场前', 3]]) {
    await page.goto(APP + '#route/' + routeId);
    await expect(page.locator('h1')).toContainText(name);
    await expect(page.locator('.timeline').first()).toBeVisible();
    await expect(page.locator('.journey a.station')).toHaveCount(count);
    await expect(page.locator('[data-route-task]')).toHaveCount(count);
    await expect(page.locator('.journey')).toBeVisible();
    const taskHeader = page.locator('#app .head').filter({
      has: page.getByRole('heading', { name: '文化任务', exact: true }),
    });
    await expect(taskHeader.getByText(`本路线共 ${count} 道任务`, { exact: false })).toBeVisible();
    expect(await page.locator('a[href^="#scene/"]').count()).toBeGreaterThanOrEqual(2 * count);
  }
});

for (const { label, viewport } of [
  { label: '手机', viewport: { width: 390, height: 844 } },
  { label: '桌面', viewport: { width: 1366, height: 768 } },
]) test(`场景完成门槛（${label}）：提交理解动作即完成并持久化`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await page.goto(APP + '#scene/scene-gz-xiguan');
  await page.locator('#scene-interaction [data-understanding]').first().click();
  await page.locator('[data-understanding-submit]').click();
  await expect(page.locator('[data-step-state="interaction"]')).toContainText('正确');
  expect((await jsonKey(page, STEPS))['scene-gz-xiguan']).toMatchObject({ read: true, interaction: true, understandingChoice: 0 });
  await expect.poll(async () => Boolean((await jsonKey(page, PROGRESS))?.['scene-gz-xiguan']?.done)).toBeTruthy();
  await page.reload();
  await expect(page.locator('[data-scene-status]')).toContainText('已完成');
  await expect(page.locator('[data-scene-completion]')).toContainText('已完成');
});

test('无旁白场景：提交理解动作即直接完成，无需文字稿替代打卡', async ({ page }) => {
  await completeByFallback(page, 'scene-cz-yingge-role');
  const steps = await jsonKey(page, STEPS);
  const progress = await jsonKey(page, PROGRESS);
  expect(steps?.['scene-cz-yingge-role']).toMatchObject({ read: true, interaction: true });
  expect(progress?.['scene-cz-yingge-role']).toMatchObject({ done: true, mode: 'simplified' });
  await page.reload();
  await expect(page.locator('[data-scene-completion]')).toContainText('已完成');
});

test('任务守卫：本场景未完成前不能提交，完成后即解锁本页任务', async ({ page }) => {
  await page.goto(APP + '#scene/scene-gz-xiguan');
  await expect(page.locator('#task-submit')).toBeDisabled();
  await completeByFallback(page, 'scene-gz-xiguan');
  await expect(page.locator('#task-submit')).toBeEnabled();
  await page.locator('#task-card .option').first().click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText(/回答正确|再想想|回答错误/);
  expect((await jsonKey(page, RESULTS))?.['task-gz-2']).toBeTruthy();
});

test('路线完成：两站完成且两题提交后记录成果', async ({ page }) => {
  await readAndUnderstand(page, 'scene-gz-xiguan');
  await expect.poll(async () => Boolean((await jsonKey(page, PROGRESS))?.['scene-gz-xiguan']?.done)).toBeTruthy();
  await completeByFallback(page, 'scene-gz-street');
  for (const sid of ['scene-gz-xiguan', 'scene-gz-street']) await submitTask(page, sid);
  const done = await jsonKey(page, ROUTE_DONE);
  expect(done?.['route-gz-city-life']).toBeTruthy();
  await page.goto(APP + '#route/route-gz-city-life');
  await expect(page.getByText('「西关生活手记」已完成')).toBeVisible();
  await expect(page.getByText('提交任务 2 次', { exact: false })).toBeVisible();
});

test('潮汕路线完成：无旁白场景使用文字稿替代完成', async ({ page }) => {
  await completeByFallback(page, 'scene-cz-yingge-role');
  await completeByFallback(page, 'scene-cz-yingge-team');
  await completeByFallback(page, 'scene-cz-yingge-legacy');
  for (const sid of ['scene-cz-yingge-role', 'scene-cz-yingge-team', 'scene-cz-yingge-legacy']) await submitTask(page, sid);
  expect((await jsonKey(page, ROUTE_DONE))?.['route-yingge-before']).toBeTruthy();
  await page.goto(APP + '#region/region-cz');
  await expect(page.locator('#app').getByText('英歌上场前', { exact: true })).toBeVisible();
});

test('删除场景记录：清除步骤和任务结果，并撤销路线成果', async ({ page }) => {
  acceptDialogs(page);
  await completeByFallback(page, 'scene-gz-xiguan');
  await completeByFallback(page, 'scene-gz-street');
  for (const sid of ['scene-gz-xiguan', 'scene-gz-street']) await submitTask(page, sid);
  expect((await jsonKey(page, ROUTE_DONE))?.['route-gz-city-life']).toBeTruthy();
  await page.goto(APP + '#me');
  await page.locator('button[data-remove]').first().click();
  await expect.poll(async () => Object.keys((await jsonKey(page, ROUTE_DONE)) || {}).length).toBe(0);
  const progress = await jsonKey(page, PROGRESS);
  const steps = await jsonKey(page, STEPS);
  expect(Object.keys(progress || {})).toHaveLength(1);
  expect(Object.keys(steps || {})).toHaveLength(1);
  const results = await jsonKey(page, RESULTS);
  expect(Object.keys(results || {})).toHaveLength(1);
});

test('刷新恢复与清空：步骤状态和路线结果可清除，设置保留', async ({ page }) => {
  acceptDialogs(page);
  await completeByFallback(page, 'scene-cz-yingge-role');
  await page.goto(APP + '#me');
  await page.locator('#clear-all').click();
  await page.locator('details.field-record-management summary').click();
  await expect(page.getByRole('heading', { name: '0 / 5 个场景', exact: true })).toBeVisible({ timeout: 10000 });
  expect(Object.keys((await jsonKey(page, PROGRESS)) || {})).toHaveLength(0);
  expect(Object.keys((await jsonKey(page, STEPS)) || {})).toHaveLength(0);
  expect(Object.keys((await jsonKey(page, RESULTS)) || {})).toHaveLength(0);
});

test('场景答疑与异常地址：审核回答、范围兜底和空提交提示', async ({ page }) => {
  await page.goto(APP + '#scene/scene-cz-yingge-role');
  await page.locator('.qa-suggest-btn').first().click();
  await expect(page.locator('#qa-result')).toContainText('来源');
  await page.locator('#qa-input').fill('今天股市行情如何？');
  await page.locator('#qa-form button[type="submit"]').click();
  await expect(page.locator('#qa-result')).toContainText('当前内容暂未覆盖');
  await page.locator('#qa-input').fill('');
  await page.locator('#qa-form button[type="submit"]').click();
  await expect(page.locator('#qa-result')).toContainText('请先输入一个问题');
  await page.goto(APP + '#scene/not-real');
  await expect(page.getByText(/没有找到这个/)).toBeVisible();
});

/* ---------- 操作级局部更新（收藏 / 笔记 / 任务） ---------- */
test('收藏局部更新：Tab 到按钮、Enter 触发后焦点仍在原按钮', async ({ page }) => {
  await page.goto(APP + '#scene/scene-gz-xiguan');
  const favBtn = page.locator('[data-fav="scene-gz-xiguan"]');
  await expect(favBtn).toHaveAttribute('aria-pressed','false');
  await page.locator('.crumb2 a').first().focus();
  let reached = false;
  for (let i = 0; i < 80; i++) {
    if (await favBtn.evaluate((el) => el === document.activeElement)) {
      reached = true;
      break;
    }
    await page.keyboard.press('Tab');
  }
  expect(reached).toBe(true);
  await page.keyboard.press('Enter');
  await expect(favBtn).toHaveAttribute('aria-pressed','true');
  await expect(favBtn).toBeFocused();
  expect(await jsonKey(page, FAVORITES)).toContain('scene-gz-xiguan');
});

test('笔记局部更新：收藏与保存不丢草稿和光标，保存提示就地更新', async ({ page }) => {
  await page.goto(APP + '#scene/scene-gz-xiguan');
  const note = page.locator('#note-text');
  const draft = '想问：趟栊门怎样兼顾通风与遮挡';
  await note.fill(draft);
  await note.evaluate((el) => el.setSelectionRange(4, 4));
  await page.locator('[data-fav="scene-gz-xiguan"]').click();
  await expect(note).toHaveValue(draft);
  expect(await note.evaluate((el) => el.selectionStart)).toBe(4);
  const save = page.locator('[data-note="scene-gz-xiguan"]');
  await save.focus();
  await page.keyboard.press('Enter');
  await expect(save).toHaveText('更新笔记');
  await expect(save).toBeFocused();
  await expect(page.locator('.card', { has: page.locator('#note-text') }).locator('p.muted')).toContainText('最后更新：');
  expect((await jsonKey(page, NOTES))?.['scene-gz-xiguan']?.text).toBe(draft);
});

test('播放中收藏：音频元素未被重建，播放不中断', async ({ page }) => {
  await page.goto(APP + '#scene/scene-gz-xiguan');
  const player = page.locator('[data-audio-player]').filter({ has: page.locator('audio[data-audio-kind="required"]') });
  await expect(player).toHaveCount(1);
  const disclosure=player.locator('xpath=ancestor::details[1]');
  if(await disclosure.count() && !(await disclosure.evaluate(el=>el.open)))await disclosure.locator('summary').first().click();
  await player.locator('.play').click();
  await expect.poll(async () => page.evaluate(() => {
    const a = document.querySelector('audio[data-audio-kind="required"]');
    return a ? !a.paused && a.currentTime > 0 : false;
  })).toBeTruthy();
  const before = await page.evaluate(() => {
    const a = document.querySelector('audio[data-audio-kind="required"]');
    window.__audioEl = a;
    return { t: a.currentTime };
  });
  await page.locator('[data-fav="scene-gz-xiguan"]').click();
  const after = await page.evaluate(() => {
    const a = document.querySelector('audio[data-audio-kind="required"]');
    return { same: a === window.__audioEl, paused: a.paused, t: a.currentTime };
  });
  expect(after.same).toBe(true);
  expect(after.paused).toBe(false);
  expect(after.t).toBeGreaterThanOrEqual(before.t);
});

test('我的探索：移除收藏与保存笔记均为局部更新', async ({ page }) => {
  await page.goto(APP + '#scene/scene-gz-xiguan');
  await page.locator('[data-fav="scene-gz-xiguan"]').click();
  await page.locator('#note-text').fill('场景笔记草稿');
  await page.locator('[data-note="scene-gz-xiguan"]').click();
  await page.goto(APP + '#me');
  await expect(page.locator('#fav-count')).toHaveText('1');
  const remove = page.locator('.record [data-fav="scene-gz-xiguan"]');
  await remove.focus();
  await page.keyboard.press('Enter');
  await expect(remove).toHaveCount(0);
  await expect(page.locator('#fav-count')).toHaveText('0');
  await expect(page.locator('.card', { hasText: '收藏的场景' })).toContainText('暂无收藏。');
  expect(await page.evaluate(() => document.activeElement?.classList.contains('card'))).toBe(true);
  await page.locator('[data-note-edit="scene-gz-xiguan"]').click();
  await page.locator('#edit-note-text').fill('改过的笔记');
  await page.locator('[data-note-save="scene-gz-xiguan"]').click();
  await expect(page.locator('[data-note-edit="scene-gz-xiguan"]')).toBeFocused();
  await expect(page.getByText('改过的笔记')).toBeVisible();
  await expect(page.locator('[data-note-save="scene-gz-xiguan"]')).toHaveCount(0);
});

test('文化圈图片：收藏不跳转或丢失焦点，并在我的探索保留入口', async ({ page }) => {
  await page.goto(APP + '#culture/guangfu');
  const photo = page.locator('.culture-photo');
  const source = photo.getByRole('link', { name: /文化资料/ });
  const favorite = photo.getByRole('button', { name: /收藏图片/ });
  await expect(source).toBeVisible();
  await expect(photo.locator('a button, button a')).toHaveCount(0);
  await source.focus();
  await page.keyboard.press('Tab');
  await expect(favorite).toBeFocused();
  await page.keyboard.press('Enter');
  const saved = photo.getByRole('button', { name: /已收藏/ });
  await expect(saved).toBeFocused();
  await expect(saved).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/#culture\/guangfu$/);
  await page.goto(APP + '#me');
  await expect(page.getByRole('link', { name: '广府文化 · 图文卡' })).toHaveAttribute('href', '#culture/guangfu');
});

test('跳到主要内容：焦点落到主内容、history 不增长、页面不重渲', async ({ page }) => {
  const cases = [
    ['首页', APP],
    ['地区页', APP + '#regions'],
    ['场景页', APP + '#scene/scene-gz-xiguan'],
    ['404', APP + '#no-such-page'],
  ];
  for (const [name, url] of cases) {
    /* 每条用例都从新文档进入：同文档 hash 跳转会保留上一页的焦点起点，Tab 无法回到页首 */
    await page.goto('about:blank');
    await page.goto(url);
    await expect(page.locator('#app'), name).toHaveAttribute('aria-busy', 'false');
    const skip = page.locator('a.skip-link');
    await page.keyboard.press('Tab');
    await expect(skip, name).toBeFocused();
    await page.evaluate(() => {
      window.__appChild = document.querySelector('#app > div');
    });
    const before = await page.evaluate(() => ({ len: history.length, hash: location.hash }));
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content'), name).toBeFocused();
    const after = await page.evaluate(() => ({
      len: history.length,
      hash: location.hash,
      same: window.__appChild === document.querySelector('#app > div'),
    }));
    expect(after.len, name).toBe(before.len);
    expect(after.hash, name).toBe(before.hash);
    expect(after.same, name).toBe(true);
    await page.keyboard.press('Tab');
    const next = await page.evaluate(() => {
      const el = document.activeElement;
      return {
        inMain: !!el && document.getElementById('main-content').contains(el),
        tag: el ? el.tagName : '',
      };
    });
    expect(next.inMain, name).toBe(true);
    expect(['A', 'BUTTON', 'INPUT', 'TEXTAREA', 'SELECT', 'SUMMARY'], name).toContain(next.tag);
  }
});

test('任务提交局部更新：结果就地出现，焦点与笔记草稿保留', async ({ page }) => {
  await completeByFallback(page, 'scene-gz-xiguan');
  await completeByFallback(page, 'scene-gz-street');
  await page.goto(APP + '#scene/scene-gz-xiguan');
  /* 同文档 hash 导航在 View Transitions 下晚一帧提交 DOM，等新页标题出现再填草稿 */
  await expect(page.locator('#app h1')).toContainText('西关茶楼');
  const note = page.locator('#note-text');
  await note.fill('任务草稿');
  await note.evaluate((el) => el.setSelectionRange(2, 2));
  await page.locator('#task-card .option').first().click();
  const submit = page.locator('#task-submit');
  await submit.focus();
  await page.evaluate(() => { window.__taskCard = document.querySelector('#task-card'); });
  await page.keyboard.press('Enter');
  await expect(page.locator('#task-result')).toBeVisible();
  await expect(page.locator('#task-result')).toContainText(/回答正确|回答错误/);
  await expect(submit).toHaveText('重新提交');
  await expect(submit).toBeFocused();
  expect(await page.evaluate(() => window.__taskCard === document.querySelector('#task-card'))).toBe(true);
  await expect(note).toHaveValue('任务草稿');
  expect(await note.evaluate((el) => el.selectionStart)).toBe(2);
  expect((await jsonKey(page, RESULTS))?.['task-gz-2']).toBeTruthy();
});
