import { test, expect } from '@playwright/test';
import { RECIPES } from '../../src/food/data/recipes.js';
import { DISH_INFO } from '../../src/food/data/encyclopedia.js';

for (const [width, height] of [[1440, 900], [1920, 1080]]) {
  test('饮食主题可查阅百科，返回原筛选且不写入食桌记录 ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const external = [];
    page.on('request', request => {
      if (new URL(request.url()).hostname.endsWith('bilibili.com')) external.push(request.url());
    });
    await page.goto('/?map=svg#topics/food');
    const trigger = page.locator('[data-food-book]');
    const book = page.locator('dialog.food-book');
    await trigger.click();
    await expect(book).toBeVisible();
    await expect(book.locator('[data-dish]')).toHaveCount(24);
    for (const [name, count] of [['潮汕', 8], ['客家', 7], ['广府', 9]]) {
      await book.getByRole('button', { name, exact: true }).click();
      await expect(book.locator('[data-dish]')).toHaveCount(count);
      await expect(book.locator('[data-dish] small')).toHaveText(Array(count).fill(name));
    }
    const dish = book.locator('[data-dish="yuefu-laohuotang"]');
    await dish.scrollIntoViewIfNeeded();
    const offset = await book.locator('.dish-list').evaluate(el => el.scrollTop);
    await dish.click();
    await expect(book.locator('h3')).toHaveText('老火排骨汤');
    await expect(book.locator('figcaption')).toContainText('猪肉 · 玉米 · 萝卜');
    await expect(book.locator('dd')).toHaveCount(3);
    await expect(book.locator('.dish-films a')).toHaveCount(2);
    await expect(book.locator('.dish-films a').first()).toHaveAttribute('href','https://www.bilibili.com/video/BV1QJKd6bEJ4');
    expect(await book.locator('.dish-detail').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(dish).toBeFocused();
    expect(await book.locator('.dish-list').evaluate(el => el.scrollTop)).toBe(offset);
    await expect(book.locator('[aria-pressed=true]')).toHaveText('广府');
    await book.locator('[data-close]').click();
    await expect(trigger).toBeFocused();
    expect(external).toEqual([]);
    expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('lingnan-food-quiz-')))).toEqual([]);
    await page.locator('#field-sheet a[href="#food-quiz"]').click();
    await expect(page.frameLocator('.food-quiz-frame').locator('#btn-start')).toBeVisible();
  });
}

test('百科覆盖正式题库全部菜品，视频编号互不重复', () => {
  expect(Object.keys(DISH_INFO).sort()).toEqual(RECIPES.map(item => item.id).sort());
  const ids = [];
  for (const item of Object.values(DISH_INFO)) {
    for (const text of [item.origin, item.method, item.taste]) expect(text.trim()).toBeTruthy();
    expect(item.videos.length).toBeGreaterThan(0);
    for (const video of item.videos) {
      expect(video.id).toMatch(/^BV[A-Za-z0-9]{10}$/);
      ids.push(video.id);
    }
  }
  expect(ids).toHaveLength(43);
  expect(new Set(ids).size).toBe(ids.length);
});
