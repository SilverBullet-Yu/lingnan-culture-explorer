import { test, expect } from '@playwright/test';

const scenes = ['role', 'team', 'legacy'].map(s => 'scene-cz-yingge-' + s);
const route = 'route-yingge-before';
const buildings = ['arcade-typical', 'chen-clan-entrance-hall'];
const go = (page, hash) => page.goto('/?map=svg#' + hash);
const read = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem('lingnan-' + k) || '{}'), key);
const understanding = ['角色形象与表演装备', '提供节奏线索并维持队形协作', '队员持续学习、排练并参与表演'];
const applied = ['保留左右手和两根短槌的完整画面', '前排队员和身旁队员的相对位置', '请队员分组带练，定期合排并轮流带新人'];
const paths = ['在临街柱列与后退的铺面之间走到隔壁', '从前场登上台阶，穿过前檐石柱之间的门洞'];

async function openStudy(page, id) {
  await page.locator('[data-scene-study="' + id + '"] [data-study-open="understanding"]').click();
  await expect(page.locator('[data-understanding-submit]')).toHaveAttribute('data-understanding-submit', id);
  await expect(page.locator('#scene-interaction')).toBeVisible();
}

async function openTask(page) {
  await page.locator('[data-study-continue]').click();
  await expect(page.locator('#task-card')).toBeVisible();
}

async function openRouteNotes(page) {
  await page.locator('[data-trip-open="notes"]').click();
  await expect(page.getByRole('dialog', { name: '英歌上场前 · 学习手记' })).toBeVisible();
}

async function chooseWithKeys(page, selector, position, text) {
  const choices = page.locator(selector);
  await expect(choices).toHaveCount(3);
  await expect(choices.nth(position)).toHaveText(text);
  await expect(choices.first()).toHaveAttribute('tabindex', '0');
  await choices.first().focus();
  await page.keyboard.press('Home');
  for (let i = 0; i < position; i++) await page.keyboard.press('ArrowDown');
  await expect(choices.nth(position)).toBeFocused();
  await expect(choices.nth(position)).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator(selector + '[tabindex="0"]')).toHaveCount(1);
}

for (const width of [1366, 390]) test.describe(width + 'px 教育精修', () => {
  test.use({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });

  test('英歌六题按显示顺序作答，理解题原下标与新版任务回显一致', async ({ page }) => {
    for (const [i, id] of scenes.entries()) {
      await go(page, 'scene/' + id);
      await openStudy(page, id);
      await expect(page.locator('#task-submit')).toBeDisabled();
      await chooseWithKeys(page, '[data-understanding]', [1, 2, 0][i], understanding[i]);
      await page.locator('[data-understanding-submit]').click();
      await expect(page.locator('[data-step-state="interaction"]')).toContainText('正确');
      expect((await read(page, 'scene-steps'))[id].understandingChoice).toBe(0);
      await openTask(page);
      await expect(page.locator('#task-card')).toContainText(['裁剪', '仅凭', '学校'][i]);
      await chooseWithKeys(page, '#task-card [data-a]', [2, 0, 1][i], applied[i]);
      await page.locator('#task-submit').click();
      await expect(page.locator('#task-result')).toContainText('回答正确');
      await expect(page.locator('#task-result')).toContainText(applied[i]);
      expect((await read(page, 'task-results'))['task-cz-' + (i + 1)]).toMatchObject({ version: 2, answer: [2, 0, 1][i], attempts: 1 });
      expect(Boolean((await read(page, 'route-completed'))[route])).toBe(i === 2);
      await page.reload();
      await openStudy(page, id);
      await expect(page.locator('[data-understanding][aria-checked="true"]')).toHaveText(understanding[i]);
      await openTask(page);
      await expect(page.locator('#task-card [aria-checked="true"]')).toHaveText(applied[i]);
      await expect(page.locator('#task-result')).toContainText('回答正确');
    }
  });

  test('无题版旧档保留原正误、缺选项与进度，改答只更新本站', async ({ page }) => {
    const stamp = '2026-12-01T12:00:00.000Z';
    const records = { 'task-cz-1': { answer: 0, attempts: 4, at: stamp }, 'task-cz-2': { answer: 2, attempts: 2, at: stamp }, 'task-cz-3': { answer: 0, at: stamp } };
    const steps = { [scenes[0]]: { interaction: true, understandingChoice: 0 }, [scenes[1]]: { interaction: true, understandingChoice: 1 }, [scenes[2]]: { interaction: true } };
    await go(page, 'home');
    await page.evaluate(data => {
      for (const [key, value] of Object.entries(data)) localStorage.setItem('lingnan-' + key, JSON.stringify(value));
    }, { 'scene-steps': steps, 'task-results': records, progress: Object.fromEntries(scenes.map(id => [id, true])), 'route-completed': { [route]: stamp } });
    await page.reload();
    for (const [i, id] of scenes.entries()) {
      await go(page, 'scene/' + id);
      await openStudy(page, id);
      await expect(page.locator('[data-step-state="interaction"]')).toContainText(['正确','再想想','未记录选项'][i]);
      await expect(page.locator('[data-understanding][aria-checked="true"]')).toHaveCount(i === 2 ? 0 : 1);
      await openTask(page);
      await expect(page.locator('#task-result')).toContainText('旧版');
      await expect(page.locator('#task-result')).toContainText(['角色形象与表演装备','替代队员观察相邻位置','通过持续排练与队员参与延续技艺'][i]);
      await expect(page.locator('#task-result')).toContainText(i === 1 ? '回答错误' : '回答正确');
      await expect(page.locator('#task-card [aria-checked="true"]')).toHaveCount(0);
    }
    await go(page, 'me');
    await expect(page.locator('#app')).toContainText('替代队员观察相邻位置');
    await expect(page.locator('#app')).toContainText('向同伴介绍上场准备时');
    expect(await read(page, 'task-results')).toEqual(records);
    expect(await read(page, 'scene-steps')).toEqual(steps);
    await go(page, 'scene/' + scenes[0]);
    await openStudy(page, scenes[0]);
    await openTask(page);
    await page.locator('#task-card [data-a]').first().click();
    await page.locator('#task-submit').click();
    await expect(page.locator('#task-result')).toContainText('第 1 次尝试');
    await expect(page.locator('#task-result')).not.toContainText('旧版');
    await page.getByRole('radio', { name: applied[0] }).click();
    await page.locator('#task-submit').click();
    await expect(page.locator('#task-result')).toContainText('回答正确');
    const updated = await read(page, 'task-results');
    expect(updated['task-cz-1']).toMatchObject({ version: 2, attempts: 2, answer: 2 });
    for (const id of ['task-cz-2', 'task-cz-3']) expect(updated[id]).toEqual(records[id]);
    expect(await read(page, 'route-completed')).toEqual({ [route]: stamp });
  });

  test('缺少 answer 的旧档优先补交中间站，零下标与错答不重做', async ({ page }) => {
    const saved = { 'task-cz-1': { answer: 0 }, 'task-cz-2': { at: '2026-12-01' }, 'task-cz-3': { version: 2, answer: 0, attempts: 2 } };
    const progress = Object.fromEntries(scenes.map(id => [id, true]));
    const steps = { [scenes[1]]: { interaction: true, understandingChoice: 0 } };
    const target = '#scene/' + scenes[1] + '/task';
    await go(page, 'home');
    await page.evaluate(data => {
      for (const [key, value] of Object.entries(data)) localStorage.setItem('lingnan-' + key, JSON.stringify(value));
    }, { progress, 'scene-steps': steps, 'task-results': saved });
    await page.reload();
    await expect(page.locator('#lh-progress .lh-continue')).toHaveAttribute('href', target);
    await page.locator('#lh-profile-btn').click();
    await expect(page.locator('[data-resume]')).toContainText('普宁英歌 · 任务 2/3');
    await expect(page.locator('[data-resume] h2')).toHaveText('声音与协作');
    await expect(page.locator('[data-resume]').getByRole('link', { name: /补交文化任务/ })).toHaveAttribute('href', target);
    // 地区图录通过实景行程提供续学入口。
    await go(page, 'region/region-cz');
    await page.locator('#field-sheet a[href="#route/' + route + '"]').click();
    await expect(page.locator('[data-route-next]')).toHaveAttribute('href', target);
    await go(page, 'scene/' + scenes[0]);
    await openStudy(page, scenes[0]);
    await openTask(page);
    await expect(page.locator('[data-scene-next]')).toBeVisible();
    await expect(page.locator('[data-scene-next]')).toHaveAttribute('href', target);
    await go(page, 'route/' + route);
    await expect(page.locator('[data-route-next]')).toHaveAttribute('href', target);
    await openRouteNotes(page);
    await expect(page.locator('[data-route-progress]')).toContainText('任务已提交 2/3');
    await expect(page.locator('[data-route-task="task-cz-2"]')).toContainText('未提交');
    await expect(page.locator('[data-route-task="task-cz-2"]')).toHaveAttribute('href', target);
    await go(page, 'me');
    await expect(page.locator('.bookmark')).toContainText('任务 2/3');
    await expect(page.locator('.bookmark .cta')).toHaveAttribute('href', target);
    await page.locator('.bookmark .cta').click();
    await expect(page.locator('#task-card')).toBeFocused();
    await expect(page.locator('[data-scene-next]')).toHaveAttribute('href', target);
    await expect(page.locator('#task-submit')).not.toHaveText('重新提交');
    await expect(page.locator('#task-card [aria-checked="true"]')).toHaveCount(0);
    expect(await read(page, 'task-results')).toEqual(saved);
    expect(await read(page, 'route-completed')).toEqual({});
    await page.locator('#task-card [data-a="1"]').click();
    await page.locator('#task-submit').click();
    await expect(page.locator('#task-result')).toContainText('第 1 次尝试');
    await page.reload();
    await expect(page.locator('[data-scene-next]')).toHaveAttribute('href', '#me');
    const results = await read(page, 'task-results');
    expect(results).toEqual({ ...saved, 'task-cz-2': { version: 2, answer: 1, attempts: 1, at: expect.any(String) } });
    expect(await read(page, 'progress')).toEqual(progress);
    expect(await read(page, 'scene-steps')).toEqual(steps);
    expect(Object.keys(await read(page, 'route-completed'))).toEqual([route]);
  });

  test('建筑判断用通行证据，键盘与图文共用门槛，两站不代替小结', async ({ page }) => {
    for (const [i, id] of buildings.entries()) {
      await go(page, 'building/' + id);
      await expect(page.locator('#gz-quiz')).toHaveAttribute('data-quiz-id', id);
      await page.locator('[data-gz-notes]').click();
      await expect(page.locator('#gz-quiz')).toBeVisible();
      await expect(page.locator('#gz-quiz h2')).toContainText(i ? '门厅' : '下雨');
      if (width === 390) {
        await expect(page.locator('[data-gz-figures]')).toBeVisible();
        await expect(page.locator('[data-gz-figures]')).toContainText(i ? '台阶' : '楼板');
      }
      await chooseWithKeys(page, '[data-gz-opt]', [1, 2][i], paths[i]);
      await page.locator('[data-gz-quiz-submit]').click();
      await expect(page.locator('[data-gz-quiz-status]')).toContainText(i ? '门洞' : '楼板');
      await expect(page.locator('[data-observed]')).toHaveText('本站已观察');
      await page.reload();
      await page.locator('[data-gz-notes]').click();
      await expect(page.locator('[data-observed]')).toBeVisible();
      await expect(page.locator('[data-observed]')).toHaveText('本站已观察');
    }
    expect((await read(page, 'route-completed'))['route-gz-architecture']).toBeUndefined();
  });
});

test('旧档半程续学：已交两题，第三题新版答错仍完成；旧建筑两站只待小结', async ({ page }) => {
  const saved = { 'task-cz-1': { answer: 0 }, 'task-cz-2': { answer: 2 } };
  await go(page, 'home');
  await page.evaluate(({ scenes, buildings, saved }) => {
    const ids = [...scenes, ...buildings.map(id => 'route-gz-architecture:' + id)];
    localStorage.setItem('lingnan-progress', JSON.stringify(Object.fromEntries(ids.map(id => [id, true]))));
    localStorage.setItem('lingnan-task-results', JSON.stringify(saved));
  }, { scenes, buildings, saved });
  await page.reload();
  await go(page, 'route/route-gz-architecture');
  await page.locator('[data-trip-open="compare"]').click();
  await expect(page.locator('[data-arch-compare-submit]')).toBeVisible();
  await expect(page.locator('[data-arch-compare-submit]')).toContainText('提交对比并完成路线');
  await go(page, 'route/' + route);
  await openRouteNotes(page);
  await expect(page.locator('[data-route-progress]')).toContainText('任务已提交 2/3');
  expect(await read(page, 'route-completed')).toEqual({});
  await page.locator('[data-route-task="task-cz-3"]').click();
  await page.getByRole('radio', { name: /整理历届队服/ }).click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('再想想');
  await page.reload();
  await expect(page.locator('#task-result')).toContainText('整理历届队服');
  expect(await read(page, 'task-results')).toMatchObject({ ...saved, 'task-cz-3': { version: 2, answer: 0 } });
  expect(Object.keys(await read(page, 'route-completed'))).toEqual([route]);
});

test('缺少 answer 时旧成果日期不挡补交，补交后保留原日期', async ({ page }) => {
  const done = { [route]: '2026-12-01T12:00:00.000Z' };
  const saved = { 'task-cz-1': { version: 2, attempts: 5 }, 'task-cz-2': { answer: 2 }, 'task-cz-3': { answer: 0 } };
  await go(page, 'home');
  await page.evaluate(data => {
    for (const [key, value] of Object.entries(data)) localStorage.setItem('lingnan-' + key, JSON.stringify(value));
  }, { progress: Object.fromEntries(scenes.map(id => [id, true])), 'task-results': saved, 'route-completed': done });
  await page.reload();
  await go(page, 'route');
  await page.locator('[data-field-choice="' + route + '"]').click();
  await expect(page.locator('#field-sheet')).toContainText('站点 3/3 已完成 · 任务已提交 2/3');
  await page.locator('#field-sheet a[href="#route/' + route + '"]').click();
  await expect(page.locator('[data-route-next]')).toHaveText('补交文化任务');
  await openRouteNotes(page);
  await expect(page.locator('[data-route-pct]')).toHaveText('83%');
  await expect(page.locator('.gz-banner')).toHaveCount(0);
  await go(page, 'me');
  await expect(page.locator('.guide-stats')).toContainText('已完成路线 0 / 2');
  await expect(page.locator('.bookmark .cta')).toHaveAttribute('href', '#scene/' + scenes[0] + '/task');
  await expect(page.locator('[data-route-del="' + route + '"]')).toHaveCount(0);
  await go(page, 'route/' + route);
  await expect(page.locator('[data-route-next]')).toHaveAttribute('href', '#scene/' + scenes[0] + '/task');
  expect(await read(page, 'route-completed')).toEqual(done);
  await page.locator('[data-route-next]').click();
  await page.locator('#task-card [data-a="0"]').click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('第 1 次尝试');
  await page.reload();
  await expect(page.locator('[data-scene-next]')).toHaveAttribute('href', '#me');
  expect(await read(page, 'route-completed')).toEqual(done);
});

test('无法对应的题版或越界选项不套入现题，也不自动覆盖', async ({ page }) => {
  const saved = { 'task-cz-1': { version: 99, answer: 2 }, 'task-cz-2': { answer: 9 } };
  await go(page, 'home');
  await page.evaluate(saved => localStorage.setItem('lingnan-task-results', JSON.stringify(saved)), saved);
  await page.reload();
  for (const id of scenes.slice(0, 2)) {
    await go(page, 'scene/' + id);
    await openStudy(page, id);
    await page.locator('[data-study-page="task"]').click();
    await expect(page.locator('#task-result')).toBeVisible();
    await expect(page.locator('#task-result')).toContainText('无法比较');
    await expect(page.locator('#task-card [aria-checked="true"]')).toHaveCount(0);
  }
  await go(page, 'me');
  await expect(page.locator('.record b').filter({ hasText: '记录不可比' })).toHaveCount(2);
  expect(await read(page, 'task-results')).toEqual(saved);
});
