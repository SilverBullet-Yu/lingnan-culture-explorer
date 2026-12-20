import { test, expect } from '@playwright/test';

const route = '#route/route-gz-architecture';

test('首页经广州地点手记进入建筑路线', async ({ page }) => {
  await page.goto('/?map=svg#home');
  await expect(page.getByRole('button', { name: '广州', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: '进入建筑文化路线', exact: true })).toHaveCount(0);
  await expect(page.locator('a[href="' + route + '"]')).toHaveCount(0);
  await page.getByRole('button', { name: '广州', exact: true }).press('Enter');
  await expect(page).toHaveURL(/#explore\/guangzhou$/);
  const food = page.getByRole('button', { name: '地方饮食', exact: true });
  await expect(food).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: '地点手记' }).press('Enter');
  const book = page.locator('#gz-book');
  await expect(book).toBeVisible();
  await expect(book).toContainText('檐下的路');
  await book.getByRole('button', { name: '收起' }).press('Enter');
  await expect(food).toHaveAttribute('aria-pressed', 'false');
  const entry = page.getByRole('button', { name: '建筑与街巷' });
  await expect(entry).toHaveAttribute('data-destination', route);
  await entry.press('Enter');
  await expect(page).toHaveURL(new RegExp(route + '$'));
  await expect(page.getByRole('heading', { name: '建筑与街巷', exact: true })).toBeVisible();
});
