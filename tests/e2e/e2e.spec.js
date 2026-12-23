/* 岭南漫游正式图文回归：英歌上场前三站三题。
   覆盖理解动作完成门槛、无旁白时的文字内容、状态持久、路线完成与撤销、潮汕主应用入口。 */
import { test, expect } from '@playwright/test';

const APP = '/?map=svg';
const ROUTE = 'route-yingge-before';
const SCENES = ['scene-cz-yingge-role', 'scene-cz-yingge-team', 'scene-cz-yingge-legacy'];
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
async function confirmAction(page, name) {
  await page.getByRole('dialog', { name: '核对这次操作' }).getByRole('button', { name }).click();
}
async function openStudy(page, section) {
  await page.locator('[data-study-open="understanding"]').click();
  if (section !== 'understanding') await page.locator('[data-study-page="' + section + '"]').click();
  await expect(page.locator('[data-study-view="' + section + '"]')).toBeVisible();
}
async function readAndUnderstand(page, sceneId) {
  await page.goto(APP + '#scene/' + sceneId);
  await expect(page.locator('[data-scene-study]')).toHaveAttribute('data-scene-study', sceneId);
  await openStudy(page, 'understanding');
  const submit = page.locator('[data-understanding-submit="' + sceneId + '"]');
  await expect(submit).toBeVisible();
  await page.locator('#scene-interaction [data-understanding]').first().click();
  await submit.click();
  await expect.poll(async () => {
    const steps = await jsonKey(page, STEPS);
    return steps?.[sceneId]?.interaction === true;
  }).toBeTruthy();
}
async function completeScene(page, sceneId) {
  await readAndUnderstand(page, sceneId);
  await expect.poll(async () => {
    const progress = await jsonKey(page, PROGRESS);
    return progress?.[sceneId]?.done === true;
  }).toBeTruthy();
}
async function submitTask(page, sceneId) {
  await page.goto(APP + '#scene/' + sceneId);
  await expect(page.locator('[data-scene-study]')).toHaveAttribute('data-scene-study', sceneId);
  await openStudy(page, 'understanding');
  await expect(page.locator('[data-scene-status="' + sceneId + '"]')).toBeVisible();
  await page.locator('[data-study-continue]').click();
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
  await expect(page.locator('.immersive-home h1')).toContainText('岭南');
  await expect(page.locator('.immersive-home .home-paper-map text[data-city]')).toHaveCount(23);
  await page.goto(APP + '#regions');
  const index = page.locator('.regions-tabs a');
  await expect(index).toHaveCount(6);
  const routes = { 'region-gz': 'route-gz-architecture', 'region-cz': ROUTE };
  const ids = await index.evaluateAll(links => links.map(link => link.hash.split('/')[1]));
  expect(ids.sort()).toEqual(['region-cz', 'region-fs', 'region-gz', 'region-hk', 'region-mo', 'region-mz']);
  for (const id of ids) {
    await page.locator('.regions-tabs a[href="#region/' + id + '"]').click();
    await expect(page.locator('.regions-tabs [aria-current="page"]')).toHaveAttribute('href', '#region/' + id);
    const entry = page.locator('#field-sheet a[href^="#route/"]');
    if (routes[id]) {
      await expect(entry).toHaveCount(1);
      await expect(entry).toHaveAttribute('href', '#route/' + routes[id]);
      await expect(entry).toBeVisible();
    } else {
      await expect(entry).toHaveCount(0);
      await expect(page.locator('#field-sheet .guide-copy')).toBeVisible();
    }
  }
  await page.goto(APP + '#region/region-cz');
  await expect(page.locator('#field-sheet h2')).toContainText('潮汕');
  await expect(page.locator('.region-status')).toHaveCount(0);
  await expect(page.locator('#field-sheet .regions-entry')).toContainText('英歌上场前');
});

test('正式图文路线详情：英歌上场前三站三题', async ({ page }) => {
  await page.goto(APP + '#route/' + ROUTE);
  await expect(page.locator('h1')).toContainText('英歌上场前');
  await expect(page.locator('.trip-page.gz-paper')).toHaveCount(1);
  const stations = page.locator('.gz-stops .gz-tile a.gz-action');
  await expect(stations).toHaveCount(SCENES.length);
  for (const [i, sid] of SCENES.entries()) {
    await expect(stations.nth(i)).toHaveAttribute('href', '#scene/' + sid);
  }
  await page.locator('[data-trip-open="notes"]').click();
  await expect(page.locator('[data-route-task]')).toHaveCount(3);
  await expect(page.locator('.gz-outcome')).toBeVisible();
  await expect(page.locator('.gz-outcome').getByText('本路线共 3 道任务', { exact: false })).toBeVisible();
  expect(await page.locator('a[href^="#scene/"]').count()).toBeGreaterThanOrEqual(2 * SCENES.length);
});

for (const { label, viewport } of [
  { label: '1080p', viewport: { width: 1920, height: 1080 } },
  { label: '笔记本', viewport: { width: 1366, height: 768 } },
]) test(`场景完成门槛（${label}）：提交理解动作即完成并持久化`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await page.goto(APP + '#scene/scene-cz-yingge-role');
  await openStudy(page, 'understanding');
  await page.locator('#scene-interaction [data-understanding="0"]').click();
  await page.locator('[data-understanding-submit]').click();
  await expect(page.locator('[data-step-state="interaction"]')).toContainText('正确');
  expect((await jsonKey(page, STEPS))['scene-cz-yingge-role']).toMatchObject({ read: true, interaction: true, understandingChoice: 0 });
  await expect.poll(async () => Boolean((await jsonKey(page, PROGRESS))?.['scene-cz-yingge-role']?.done)).toBeTruthy();
  await page.reload();
  await openStudy(page, 'understanding');
  await expect(page.locator('[data-scene-status]')).toContainText('已完成');
  await expect(page.locator('[data-scene-completion]')).toContainText('已完成');
});

test('无旁白场景：有文字稿，提交理解动作即可完成而无需声音打卡', async ({ page }) => {
  await completeScene(page, 'scene-cz-yingge-role');
  await expect(page.locator('audio[data-audio-kind="required"]')).toHaveCount(0);
  await page.locator('[data-study-page="sound"]').click();
  const transcript = page.locator('.journal-sound details.source');
  await transcript.getByText('场景声音与文字稿', { exact: true }).click();
  await expect(transcript.getByText(/先看眉眼和色块/)).toBeVisible();
  await expect(transcript.getByText(/本场景暂无旁白音频/)).toBeVisible();
  const steps = await jsonKey(page, STEPS);
  const progress = await jsonKey(page, PROGRESS);
  expect(steps?.['scene-cz-yingge-role']).toMatchObject({ read: true, interaction: true });
  expect(steps?.['scene-cz-yingge-role']).not.toHaveProperty('audio');
  expect(steps?.['scene-cz-yingge-role']).not.toHaveProperty('fallback');
  expect(progress?.['scene-cz-yingge-role']).toMatchObject({ done: true, mode: 'simplified' });
  await page.reload();
  await openStudy(page, 'understanding');
  await expect(page.locator('[data-scene-completion]')).toContainText('已完成');
});

test('任务守卫：本场景未完成前不能提交，完成后即解锁本页任务', async ({ page }) => {
  await page.goto(APP + '#scene/scene-cz-yingge-role');
  await openStudy(page, 'task');
  await expect(page.locator('#task-submit')).toBeDisabled();
  await page.locator('[data-study-page="understanding"]').click();
  await page.locator('[data-understanding="0"]').click();
  await page.locator('[data-understanding-submit]').click();
  await expect(page.locator('[data-scene-completion]')).toContainText('已完成');
  await page.locator('[data-study-continue]').click();
  await expect(page.locator('#task-submit')).toBeEnabled();
  await page.locator('#task-card .option').first().click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText(/回答正确|再想想|回答错误/);
  expect((await jsonKey(page, RESULTS))?.['task-cz-1']).toBeTruthy();
});

test('路线完成：三站完成且三题提交后记录成果', async ({ page }) => {
  for (const sid of SCENES) await completeScene(page, sid);
  for (const sid of SCENES.slice(0, -1)) await submitTask(page, sid);
  expect((await jsonKey(page, ROUTE_DONE))?.[ROUTE]).toBeUndefined();
  await submitTask(page, SCENES.at(-1));
  expect((await jsonKey(page, ROUTE_DONE))?.[ROUTE]).toBeTruthy();
  await page.goto(APP + '#route/' + ROUTE);
  await page.locator('[data-trip-open="notes"]').click();
  await expect(page.getByText('「英歌上场前」已完成')).toBeVisible();
  await expect(page.locator('.gz-banner')).toContainText('本轮任务 3/3');
  await page.locator('.gz-banner a[href="#me"]').click();
  await expect(page.locator('.record').filter({ hasText: '英歌上场前 · 已完成' })).toContainText('提交任务 3 次');
  await page.goto(APP + '#region/region-cz');
  await expect(page.locator('#field-sheet').getByRole('link', { name: /英歌上场前/ })).toBeVisible();
});

test('删除场景记录：清除对应步骤和任务结果，并撤销路线成果', async ({ page }) => {
  for (const sid of SCENES) await completeScene(page, sid);
  for (const sid of SCENES) await submitTask(page, sid);
  expect((await jsonKey(page, ROUTE_DONE))?.[ROUTE]).toBeTruthy();
  await page.goto(APP + '#me');
  await page.locator('button[data-remove="scene-cz-yingge-role"]').click();
  await confirmAction(page, '移除记录');
  await expect.poll(async () => Object.keys((await jsonKey(page, ROUTE_DONE)) || {}).length).toBe(0);
  expect(Object.keys((await jsonKey(page, PROGRESS)) || {}).sort()).toEqual(SCENES.slice(1).sort());
  expect(Object.keys((await jsonKey(page, STEPS)) || {}).sort()).toEqual(SCENES.slice(1).sort());
  expect(Object.keys((await jsonKey(page, RESULTS)) || {}).sort()).toEqual(['task-cz-2', 'task-cz-3']);
});

test('清空：步骤、任务和路线成果可清除，设置保留', async ({ page }) => {
  for (const sid of SCENES) await completeScene(page, sid);
  for (const sid of SCENES) await submitTask(page, sid);
  expect((await jsonKey(page, ROUTE_DONE))?.[ROUTE]).toBeTruthy();
  await page.locator('[data-study-page="sound"]').click();
  await page.locator('#phrase-lang').click();
  await expect(page.locator('.phrase-meaning')).toContainText('Meaning');
  await page.goto(APP + '#me');
  await page.locator('#clear-all').click();
  await confirmAction(page, '清除记录');
  await page.locator('details.field-record-management > summary').click();
  await expect(page.getByRole('heading', { name: '0 / 3 个场景', exact: true })).toBeVisible({ timeout: 10000 });
  await expect(page.locator('.lh-global')).toContainText('站点进度 0/5');
  expect(await jsonKey(page, 'lingnan-settings')).toMatchObject({ phraseLang: 'en' });
  expect(Object.keys((await jsonKey(page, ROUTE_DONE)) || {})).toHaveLength(0);
  expect(Object.keys((await jsonKey(page, PROGRESS)) || {})).toHaveLength(0);
  expect(Object.keys((await jsonKey(page, STEPS)) || {})).toHaveLength(0);
  expect(Object.keys((await jsonKey(page, RESULTS)) || {})).toHaveLength(0);
});

test('我的探索按当前课程展示、导出和清除，共用存储中其他数据保持原样', async ({ page }) => {
  const other = 'unrelated-item';
  const note = { text: '独立数据样本', at: '2026-12-01' };
  const trace = { text: note.text, hash: '#scene/' + other };
  const shared = {
    [NOTES]: { [other]: note }, [PROGRESS]: { [other]: true },
    [STEPS]: { [other]: { read: true } }, [RESULTS]: { [other]: { answer: 1 } },
    [ROUTE_DONE]: { [other]: note.at }, [FAVORITES]: [other],
    'lingnan-phrase-assess': { [other]: { level: note.text } }, 'lingnan-trace': [trace],
  };
  await page.goto(APP + '#home');
  await page.evaluate(({ shared, id }) => {
    for (const [key, value] of Object.entries(shared)) localStorage.setItem(key, JSON.stringify(value));
    localStorage.setItem('lingnan-notes', JSON.stringify({
      ...shared['lingnan-notes'], [id]: { text: '我的观察', at: '2026-12-02' },
    }));
  }, { shared, id: SCENES[0] });
  await page.goto(APP + '#me');
  await page.reload();
  await expect(page.locator('#app')).not.toContainText(note.text);
  await expect(page.locator('[data-fav-count]').first()).toHaveText('0');
  const download = page.waitForEvent('download');
  await page.locator('#export-journal').click();
  const file = await (await download).createReadStream();
  file.setEncoding('utf8');
  let report = '';
  for await (const chunk of file) report += chunk;
  expect(report).toContain('我的观察');
  expect(report).not.toContain(other);
  expect(report).not.toContain(note.text);
  await page.locator('#clear-all').click();
  await confirmAction(page, '清除记录');
  await expect(page.locator('details.field-record-management')).toBeVisible();
  for (const [key, value] of Object.entries(shared)) expect(await jsonKey(page, key)).toEqual(value);
});

test('场景答疑与异常地址：审核回答、范围兜底和空提交提示', async ({ page }) => {
  await page.goto(APP + '#scene/scene-cz-yingge-role');
  await openStudy(page, 'qa');
  await page.locator('.qa-suggest-btn').first().click();
  await expect(page.locator('#qa-result.good p')).toHaveText(/.+/);
  await expect(page.locator('#qa-result')).not.toContainText('来源');
  const example = await page.locator('.qa-suggest-btn').first().innerText();
  await expect(page.locator('#qa-input')).toHaveAttribute('placeholder', '例如：' + example);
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
  await page.goto(APP + '#scene/scene-cz-yingge-role');
  await openStudy(page, 'note');
  const favBtn = page.locator('[data-fav="scene-cz-yingge-role"]');
  await expect(favBtn).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('[data-study-page="note"]')).toBeFocused();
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
  expect(await jsonKey(page, FAVORITES)).toContain('scene-cz-yingge-role');
});

test('笔记局部更新：收藏与保存不丢草稿和光标，保存提示就地更新', async ({ page }) => {
  await page.goto(APP + '#scene/scene-cz-yingge-role');
  await openStudy(page, 'note');
  const note = page.locator('#note-text');
  const draft = '想问：脸谱怎样帮助观众辨认角色';
  await note.fill(draft);
  await note.evaluate((el) => el.setSelectionRange(4, 4));
  await page.locator('[data-fav="scene-cz-yingge-role"]').click();
  await expect(note).toHaveValue(draft);
  expect(await note.evaluate((el) => el.selectionStart)).toBe(4);
  const save = page.locator('[data-note="scene-cz-yingge-role"]');
  await save.focus();
  await page.keyboard.press('Enter');
  await expect(save).toHaveText('更新笔记');
  await expect(save).toBeFocused();
  await expect(page.locator('.card', { has: page.locator('#note-text') }).locator('p.muted')).toContainText('最后更新：');
  expect((await jsonKey(page, NOTES))?.['scene-cz-yingge-role']?.text).toBe(draft);
});

test('播放环境声时跨页收藏：音频元素未被重建，播放不中断', async ({ page, context }) => {
  const peer = await context.newPage();
  await peer.goto(APP + '#scene/scene-cz-yingge-role');
  await openStudy(peer, 'note');
  await page.goto(APP + '#scene/scene-cz-yingge-role');
  await page.locator('[data-study-open="story"]').click();
  const disclosure = page.locator('details.journal-more');
  const player = disclosure.locator('[data-audio-player]');
  const audio = player.locator('audio');
  await expect(player).toHaveCount(1);
  await disclosure.locator('summary').click();
  await player.locator('.play').click();
  await expect.poll(() => audio.evaluate(el => !el.paused && el.currentTime > 0)).toBe(true);
  const before = await audio.evaluate(el => {
    window.__audioEl = el;
    return el.currentTime;
  });
  await peer.locator('[data-fav="scene-cz-yingge-role"]').click();
  await expect(page.locator('[data-fav="scene-cz-yingge-role"]')).toHaveAttribute('aria-pressed', 'true');
  const after = await audio.evaluate(el => ({ same: el === window.__audioEl, paused: el.paused, t: el.currentTime }));
  expect(after.same).toBe(true);
  expect(after.paused).toBe(false);
  expect(after.t).toBeGreaterThanOrEqual(before);
});

test('我的探索：移除收藏与保存笔记均为局部更新', async ({ page }) => {
  await page.goto(APP + '#scene/scene-cz-yingge-role');
  await openStudy(page, 'note');
  await page.locator('[data-fav="scene-cz-yingge-role"]').click();
  await page.locator('#note-text').fill('场景笔记草稿');
  await page.locator('[data-note="scene-cz-yingge-role"]').click();
  await page.goto(APP + '#me');
  await expect(page.locator('#fav-count')).toHaveText('1');
  await expect(page.locator('.guide-stats [data-fav-count]')).toHaveText('1');
  const remove = page.locator('.record [data-fav="scene-cz-yingge-role"]');
  await remove.focus();
  await page.keyboard.press('Enter');
  await expect(remove).toHaveCount(0);
  await expect(page.locator('#fav-count')).toHaveText('0');
  await expect(page.locator('.guide-stats [data-fav-count]')).toHaveText('0');
  await expect(page.locator('.card', { hasText: '收藏的场景' })).toContainText('暂无收藏。');
  expect(await page.evaluate(() => document.activeElement?.classList.contains('card'))).toBe(true);
  await page.locator('[data-note-edit="scene-cz-yingge-role"]').click();
  await page.locator('#edit-note-text').fill('改过的笔记');
  await page.locator('[data-note-save="scene-cz-yingge-role"]').click();
  await expect(page.locator('[data-note-edit="scene-cz-yingge-role"]')).toBeFocused();
  await expect(page.getByText('改过的笔记')).toBeVisible();
  await expect(page.locator('[data-note-save="scene-cz-yingge-role"]')).toHaveCount(0);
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
    ['场景页', APP + '#scene/scene-cz-yingge-role'],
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
  await completeScene(page, 'scene-cz-yingge-role');
  await completeScene(page, 'scene-cz-yingge-team');
  await page.goto(APP + '#scene/scene-cz-yingge-role');
  /* 同文档 hash 导航在 View Transitions 下晚一帧提交 DOM，等新页标题出现再填草稿 */
  await expect(page.locator('#app h1')).toContainText('角色与装备');
  await openStudy(page, 'note');
  const note = page.locator('#note-text');
  await note.fill('任务草稿');
  await note.evaluate((el) => el.setSelectionRange(2, 2));
  await page.locator('[data-study-page="task"]').click();
  await page.locator('#task-card .option').first().click();
  const submit = page.locator('#task-submit');
  await submit.focus();
  await page.evaluate(() => { window.__taskCard = document.querySelector('#task-card'); });
  await page.keyboard.press('Enter');
  await expect(page.locator('#task-result')).toBeVisible();
  await expect(page.locator('#task-result')).toContainText('再想想（第 1 次尝试）');
  await expect(submit).toHaveText('重新提交');
  await expect(submit).toBeFocused();
  expect(await page.evaluate(() => window.__taskCard === document.querySelector('#task-card'))).toBe(true);
  await page.locator('[data-study-page="note"]').click();
  await expect(note).toHaveValue('任务草稿');
  expect(await note.evaluate((el) => el.selectionStart)).toBe(2);
  expect((await jsonKey(page, RESULTS))?.['task-cz-1']).toBeTruthy();
});

test('种子接口与静态种子都失败时提示检查连接，恢复后可直接重试', async ({ page }) => {
  await page.route('**/api/seed-data', route => route.fulfill({ status: 500, body: 'fail' }), { times: 1 });
  await page.route('**/assets/seed-data.json', route => route.fulfill({ status: 500, body: 'fail' }), { times: 1 });
  await page.goto(APP + '#home');
  const empty = page.locator('#app').getByRole('alert');
  await expect(empty).toContainText('地图与学习资料加载失败，请检查连接后重试。');
  await empty.getByRole('button', { name: '重试加载' }).click();
  await expect(page.locator('.immersive-home h1')).toContainText('岭南游纪');
  await expect(empty).toHaveCount(0);
});
