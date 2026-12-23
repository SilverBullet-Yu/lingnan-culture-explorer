import { test, expect } from '@playwright/test';

const scene = '/?map=svg#scene/scene-cz-yingge-role';
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-task-results') || '{}'));

test.beforeEach(async ({ page }) => {
  await page.goto(scene);
  await page.locator('[data-study-open="task"]').click();
});

test('本站文化任务可直接作答，选择后须提交才记录进度', async ({ page }) => {
  const status = page.locator('[data-scene-status]');
  await expect(page.locator('#task-card')).toBeVisible();
  await expect(page.locator('[data-study-page="understanding"]')).toHaveCount(0);
  await expect(page.locator('#task-card [data-a]')).toHaveCount(3);
  await page.locator('#task-card [data-a="0"]').click();
  await expect(status).toContainText('未完成');
  expect(await saved(page)).toEqual({});
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('已记录本次提交');
  await expect(status).toContainText('已完成');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-progress'))))
    .toHaveProperty('scene-cz-yingge-role');
  expect(await page.evaluate(() => localStorage.getItem('lingnan-scene-steps'))).toBeNull();
});

test('文化任务重新提交按本次选择反馈', async ({ page }) => {
  for (const [choice, feedback] of [[2, '回答正确'], [0, '再想想'], [2, '回答正确']]) {
    await page.locator('#task-card [data-a="' + choice + '"]').click();
    await page.locator('#task-submit').click();
    await expect(page.locator('#task-result')).toContainText(feedback);
  }
});

test('文化任务改选未提交时保留原记录，重新提交后刷新只回显最新答案', async ({ page }) => {
  await page.locator('#task-card [data-a="2"]').click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('已记录本次提交');
  const first = await saved(page);
  expect(first['task-cz-1']).toMatchObject({ answer: 2, attempts: 1 });
  await page.locator('#task-card [data-a="0"]').click();
  expect(await saved(page)).toEqual(first);
  await page.locator('#task-submit').click();
  await page.goto(scene + '/task');
  await page.reload();
  await expect(page.locator('#task-card [data-a="0"]')).toHaveAttribute('aria-checked', 'true');
  const results = await saved(page);
  expect(Object.keys(results)).toEqual(['task-cz-1']);
  expect(results['task-cz-1']).toMatchObject({ answer: 0, attempts: 2, firstError: true });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-route-completed') || '{}'))).toEqual({});
});
