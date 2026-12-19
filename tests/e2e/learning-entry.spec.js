import { test, expect } from '@playwright/test';

const route = '#route/route-gz-architecture';

test('首页经广州地点手记进入建筑路线，旧地址仍兼容', async ({ page }) => {
  await page.goto('/?map=svg#home');
  await expect(page.locator('a[href="' + route + '"]')).toHaveCount(0);
  await page.getByRole('button', { name: '广州', exact: true }).press('Enter');
  await expect(page).toHaveURL(/#explore\/guangzhou$/);
  await page.getByRole('button', { name: '地点手记' }).press('Enter');
  const book = page.locator('#gz-book');
  await expect(book).toBeVisible();
  await expect(book).toContainText('檐下的路');
  await book.getByRole('button', { name: '收起' }).press('Enter');
  const entry = page.getByRole('button', { name: '建筑与街巷' });
  await expect(entry).toHaveAttribute('data-destination', route);
  await entry.press('Enter');
  await expect(page).toHaveURL(new RegExp(route + '$'));
  await expect(page.getByRole('heading', { name: '建筑与街巷', exact: true })).toBeVisible();
  await page.goto('/learning/index.html');
  await expect(page).toHaveURL(new RegExp(route + '$'));
  await expect(page.locator('#stage1,#stage2,#complete')).toHaveCount(0);
});
