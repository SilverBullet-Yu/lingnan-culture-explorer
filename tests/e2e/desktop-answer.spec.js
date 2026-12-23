import { test, expect } from '@playwright/test';

const scene = '/?map=svg#scene/scene-cz-yingge-role';
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-task-results') || '{}'));

test.beforeEach(async ({ page }) => {
  await page.goto(scene);
  await page.locator('[data-study-open="understanding"]').click();
});

test('只选择理解题不解锁文化任务，提交后才记录本站', async ({ page }) => {
  await page.locator('[data-understanding="0"]').click();
  await expect(page.locator('[data-study-continue]')).toBeHidden();
  await expect(page.locator('#task-submit')).toBeDisabled();
  await page.locator('[data-understanding-submit]').click();
  await expect(page.locator('[data-study-continue]')).toBeVisible();
  expect(await saved(page)).toEqual({});
});

test('理解题重新提交按本次选择反馈，改错仍可进入文化任务', async ({ page }) => {
  for (const [choice, tone] of [[0, 'correct'], [1, 'incorrect'], [0, 'correct']]) {
    await page.locator('[data-understanding="' + choice + '"]').click();
    await page.locator('[data-understanding-submit]').click();
    await expect(page.locator('[data-step-state="interaction"]')).toHaveAttribute('data-answer', tone);
    await expect(page.locator('[data-study-continue]')).toBeVisible();
  }
});

test('文化任务改选未提交时保留原记录，重新提交后刷新只回显最新答案', async ({ page }) => {
  await page.locator('[data-understanding="0"]').click();
  await page.locator('[data-understanding-submit]').click();
  await page.locator('[data-study-continue]').click();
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
