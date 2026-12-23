/* 桌面端学习进度回归（路线页 / 我的探索）：
   1) 路线列表与路线详情分开显示「站点数」与「任务数」，完成度按「站点 + 任务」合并计算
      （3/3 站点 + 0/3 任务不等于 100%）；
   2) 只完成部分步骤时：我的探索显示「学习中」并可回到原场景，路线卡不报「未开始」，清空管理仍可用；
   3) 每站可以直接作答，首次作答与续学剩题入口均指向 #scene/<id>/task；
   4) 全部提交后不再把第一站推荐成「继续」。
   夹具对照 public/assets/seed-data.json：route-yingge-before = scene-cz-yingge-role / scene-cz-yingge-team / scene-cz-yingge-legacy，
   任务 task-cz-1 / task-cz-2 / task-cz-3（第 2 版）。
   走仓库统一的 page 夹具与 baseURL（相对 URL），不自带服务：正式 build / preview 与开发服务器均可验收。 */
import { test, expect } from '@playwright/test';

const APP = '/?map=svg';
const CZ_SCENES = ['scene-cz-yingge-role', 'scene-cz-yingge-team', 'scene-cz-yingge-legacy'];
const CZ_TASKS = [['task-cz-1', 2], ['task-cz-2', 0], ['task-cz-3', 1]];

/* 直接写入本机学习记录，避免为准备进度而重复走完整交互 */
async function seed(page, entries) {
  await page.addInitScript((data) => {
    Object.keys(data).forEach((key) => localStorage.setItem(key, JSON.stringify(data[key])));
  }, entries);
}

/* 潮汕路线三个场景全部完成 */
function allDone() {
  const progress = {};
  CZ_SCENES.forEach((id) => { progress[id] = true; });
  return { 'lingnan-progress': progress };
}

/* 潮汕路线三道任务全部提交（答案取自种子数据） */
function allSubmitted() {
  const results = {};
  CZ_TASKS.forEach(([id, answer]) => { results[id] = { answer, version: 2, at: '2026-01-05T00:00:00.000Z' }; });
  return results;
}

async function selectRoute(page) {
  await page.goto(APP + '#route');
  await expect(page.locator('.field-rows [data-field-choice]')).toHaveCount(2);
  const row = page.locator('[data-field-choice="route-yingge-before"]');
  await expect(row).toContainText('3 站图文');
  await expect(row).toContainText('3 道任务');
  await row.click();
  const sheet = page.locator('#field-sheet');
  await expect(sheet.locator('h2')).toHaveText('英歌上场前');
  await expect(sheet.locator('.field-journey a')).toHaveCount(3);
  return sheet;
}

async function openJournal(page) {
  await page.locator('[data-trip-open="notes"]').click();
  const journal = page.getByRole('dialog', { name: '英歌上场前 · 学习手记' });
  await expect(journal).toBeVisible();
  return journal;
}

test('路线列表与详情分开显示站点数与任务数', async ({ page }) => {
  const sheet = await selectRoute(page);
  await expect(sheet).toContainText('站点 0/3 已完成 · 任务已提交 0/3');
  await sheet.locator('a[href="#route/route-yingge-before"]').click();
  const journal = await openJournal(page);
  await expect(journal.locator('[data-route-progress]')).toHaveText('站点 0/3 已完成 · 任务已提交 0/3');
  await journal.locator('.trip-meta summary').click();
  await expect(journal.locator('.fact', { hasText: '站点数量' })).toContainText('3 个站点');
  await expect(journal.locator('.fact', { hasText: '任务数量' })).toContainText('3 道任务');
});

test('路线完成度按站点与任务合并计算：3/3 站点 + 0/3 任务不是 100%', async ({ page }) => {
  await seed(page, allDone());
  const sheet = await selectRoute(page);
  await expect(sheet).toContainText('站点 3/3 已完成 · 任务已提交 0/3');
  await sheet.locator('a[href="#route/route-yingge-before"]').click();
  await expect(page.locator('[data-trip-count]')).toHaveText('3 / 3');
  const journal = await openJournal(page);
  await expect(journal.locator('[data-route-pct]')).toHaveText('50%');
  await expect(journal.locator('[data-route-progress]')).toHaveText('站点 3/3 已完成 · 任务已提交 0/3');
  await expect(journal.locator('.gz-banner')).toHaveCount(0);
});

test('只完成部分步骤时：我的探索显示学习中并可回到原场景，路线卡不报未开始，清空管理仍可用', async ({ page }) => {
  await seed(page, { 'lingnan-scene-steps': { 'scene-cz-yingge-role': { read: true } } });

  const sheet = await selectRoute(page);
  await sheet.locator('a[href="#route/route-yingge-before"]').click();
  const card = page.locator('.gz-stops a[href="#scene/scene-cz-yingge-role"]');
  await expect(card).toContainText('学习中');
  await expect(page.locator('[data-route-next]')).toHaveText('继续探索');
  await expect(card).not.toContainText('未开始');

  await page.goto(APP + '#me');
  const row = page.locator('[data-learning="scene-cz-yingge-role"]');
  await expect(row).toContainText('学习中');
  await expect(row).toContainText('角色与装备');
  await expect(row.getByRole('link', { name: '继续学习 →' })).toHaveAttribute('href', '#scene/scene-cz-yingge-role');
  await expect(page.locator('#takes-list')).toBeVisible();
  await expect(page.locator('#clear-all')).toBeVisible();
});

test('首次开启路线即可从手记直达三站任务，未提交时不记录进度', async ({ page }) => {
  await page.goto(APP + '#route/route-yingge-before');
  const journal = await openJournal(page);
  await expect(journal.getByRole('link', { name: /去作答/ })).toHaveCount(3);
  for (const [i, id] of CZ_SCENES.entries()) {
    const row = journal.locator('[data-route-task="' + CZ_TASKS[i][0] + '"]');
    await expect(row).toHaveAttribute('href', '#scene/' + id + '/task');
    await expect(row).toContainText('未提交');
    await expect(row).toContainText(['角色与装备', '声音与协作', '排练与传承'][i]);
  }
  await journal.locator('[data-route-task="task-cz-1"]').click();
  await expect(page.locator('#task-card')).toBeFocused();
  await expect(page.locator('#task-submit')).toBeEnabled();
  await expect(page.locator('#lh-progress')).toContainText('站点进度 0/5');
});

test('旧档已完成站点后去作答与续学剩题入口指向 #scene/<id>/task', async ({ page }) => {
  await seed(page, allDone());
  await page.goto(APP + '#route/route-yingge-before');
  await expect(page.getByRole('link', { name: '补交文化任务' })).toHaveAttribute('href', '#scene/scene-cz-yingge-role/task');
  await openJournal(page);
  await expect(page.locator('[data-route-task="task-cz-1"]')).toHaveAttribute('href', '#scene/scene-cz-yingge-role/task');
  await expect(page.locator('[data-route-task="task-cz-2"]')).toHaveAttribute('href', '#scene/scene-cz-yingge-team/task');
  await expect(page.locator('[data-route-task="task-cz-3"]')).toHaveAttribute('href', '#scene/scene-cz-yingge-legacy/task');
  await expect(page.getByRole('link', { name: '去作答 →', exact: false })).toHaveCount(3);
  await expect(page.getByRole('link', { name: /去作答/ }).first()).toHaveAttribute('href', '#scene/scene-cz-yingge-role/task');
});

test('全部提交后不再把第一站推荐成继续', async ({ page }) => {
  await seed(page, {
    ...allDone(),
    'lingnan-task-results': allSubmitted(),
    'lingnan-route-completed': { 'route-yingge-before': '2026-01-05T00:00:00.000Z' },
  });
  await page.goto(APP + '#route/route-yingge-before');
  await expect(page.locator('[data-route-next]')).toHaveAttribute('href', '#me');
  await expect(page.locator('[data-route-next]')).toHaveText('查看探索成果');
  await expect(page.getByRole('link', { name: '继续探索' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: '从首站开始' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: '补交文化任务' })).toHaveCount(0);
  const journal = await openJournal(page);
  await expect(journal.getByText('「英歌上场前」已完成')).toBeVisible();
  await expect(journal.locator('[data-route-pct]')).toHaveText('100%');
});
