/* 桌面端学习进度回归（路线页 / 我的探索）：
   1) 路线列表与路线详情分开显示「场景数」与「任务数」，完成度按「场景 + 任务」合并计算
      （3/3 场景 + 0/3 任务不等于 100%）；
   2) 只完成部分步骤时：我的探索显示「学习中」并可回到原场景，路线卡不报「未开始」，清空管理仍可用；
   3) 任务未解锁时不出现「去作答」假按钮，只给缺项与下一场景；解锁后去作答与续学剩题入口指向 #scene/<id>/task；
   4) 全部提交后不再把第一站推荐成「继续」。
   夹具对照 public/assets/seed-data.json：route-yingge-before = scene-cz-yingge-role / scene-cz-yingge-team / scene-cz-yingge-legacy，
   任务 task-cz-1 / task-cz-2 / task-cz-3（正确选项均为 0）。
   走仓库统一的 page 夹具与 baseURL（相对 URL），不自带服务：正式 build / preview 与开发服务器均可验收。 */
import { test, expect } from '@playwright/test';

const APP = '/?map=svg';
const CZ_SCENES = ['scene-cz-yingge-role', 'scene-cz-yingge-team', 'scene-cz-yingge-legacy'];
const CZ_TASKS = [['task-cz-1', 0], ['task-cz-2', 0], ['task-cz-3', 0]];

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
  CZ_TASKS.forEach(([id, answer]) => { results[id] = { answer, at: '2026-01-05T00:00:00.000Z' }; });
  return results;
}

/* 路线详情页的「路线进度」卡片（页面内唯一） */
function progressCard(page) {
  return page.locator('.card').filter({ hasText: '路线进度' });
}

test('路线列表与详情分开显示场景数与任务数', async ({ page }) => {
  await page.goto(APP + '#route');
  const catalog = page.locator('details.field-catalog');
  await catalog.locator('summary').click();
  await expect(catalog.locator('[data-route-card]')).toHaveCount(1);
  const card = catalog.locator('[data-route-card=route-yingge-before]');
  await expect(card).toContainText('3 个场景');
  await expect(card).toContainText('3 道任务');
  await expect(card).toContainText('场景 0/3');
  await expect(card).toContainText('任务 0/3');

  await page.goto(APP + '#route/route-yingge-before');
  await expect(page.locator('.fact', { hasText: '场景数量' })).toContainText('3 个场景');
  await expect(page.locator('.fact', { hasText: '任务数量' })).toContainText('3 道任务');
  await expect(progressCard(page)).toContainText('场景 0/3 已完成');
  await expect(progressCard(page)).toContainText('任务已提交 0/3');
});

test('路线完成度按场景与任务合并计算：3/3 场景 + 0/3 任务不是 100%', async ({ page }) => {
  await seed(page, allDone());
  await page.goto(APP + '#route/route-yingge-before');
  await expect(progressCard(page).locator('b').first()).toHaveText('50%');

  await page.goto(APP + '#route');
  await page.locator('details.field-catalog summary').click();
  const card = page.locator('details.field-catalog [data-route-card=route-yingge-before]');
  await expect(card).toContainText('场景 3/3');
  await expect(card).toContainText('任务 0/3');
  await expect(card.locator('.bar i')).toHaveAttribute('style', /width:\s*50%/);
});

test('只完成部分步骤时：我的探索显示学习中并可回到原场景，路线卡不报未开始，清空管理仍可用', async ({ page }) => {
  await seed(page, { 'lingnan-scene-steps': { 'scene-cz-yingge-role': { read: true } } });

  await page.goto(APP + '#route');
  await page.locator('details.field-catalog summary').click();
  const card = page.locator('details.field-catalog [data-route-card=route-yingge-before]');
  await expect(card).toContainText('学习中');
  await expect(card).not.toContainText('未开始');

  await page.goto(APP + '#me');
  const row = page.locator('[data-learning="scene-cz-yingge-role"]');
  await expect(row).toContainText('学习中');
  await expect(row).toContainText('角色与装备');
  await expect(row.getByRole('link', { name: '继续学习 →' })).toHaveAttribute('href', '#scene/scene-cz-yingge-role');
  await expect(page.locator('#takes-list')).toBeVisible();
  await expect(page.locator('#clear-all')).toBeVisible();
});

test('任务未解锁时不出现去作答按钮，只给缺项与下一场景', async ({ page }) => {
  await page.goto(APP + '#route/route-yingge-before');
  await expect(page.getByRole('link', { name: /去作答/ })).toHaveCount(0);
  await expect(page.locator('a[href$="/task"]')).toHaveCount(0);

  const row = page.locator('[data-route-task="task-cz-1"]');
  await expect(row).toHaveAttribute('data-route-task-locked', 'true');
  await expect(row).not.toContainText('去作答');
  await expect(row).toContainText('提交本站理解题后可作答');
  await expect(row).toContainText('角色与装备');
  await expect(row.locator('a[href="#scene/scene-cz-yingge-role"]')).toHaveCount(1);
});

test('解锁后去作答与续学剩题入口指向 #scene/<id>/task', async ({ page }) => {
  await seed(page, allDone());
  await page.goto(APP + '#route/route-yingge-before');
  await expect(page.locator('[data-route-task="task-cz-1"]')).toHaveAttribute('href', '#scene/scene-cz-yingge-role/task');
  await expect(page.locator('[data-route-task="task-cz-2"]')).toHaveAttribute('href', '#scene/scene-cz-yingge-team/task');
  await expect(page.locator('[data-route-task="task-cz-3"]')).toHaveAttribute('href', '#scene/scene-cz-yingge-legacy/task');
  await expect(page.getByRole('link', { name: '去作答任务 →' })).toHaveAttribute('href', '#scene/scene-cz-yingge-role/task');
  await expect(page.getByRole('link', { name: /去作答/ }).first()).toHaveAttribute('href', '#scene/scene-cz-yingge-role/task');
});

test('全部提交后不再把第一站推荐成继续', async ({ page }) => {
  await seed(page, {
    ...allDone(),
    'lingnan-task-results': allSubmitted(),
    'lingnan-route-completed': { 'route-yingge-before': '2026-01-05T00:00:00.000Z' },
  });
  await page.goto(APP + '#route/route-yingge-before');
  await expect(page.getByText('「英歌上场前」已完成')).toBeVisible();
  await expect(page.getByRole('link', { name: '继续探索' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: '开始第一站' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: '去作答任务 →' })).toHaveCount(0);
  await expect(progressCard(page).locator('b').first()).toHaveText('100%');
});