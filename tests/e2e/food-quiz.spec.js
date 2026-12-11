/* 美食合成猜菜接入：路由内嵌独立页面、外壳豁免、返回链接与「我的探索」记录区。 */
import { expect, test } from '@playwright/test';
import { RECIPES } from '../../src/food/data/recipes.js';

const FRAME = 'iframe[title="岭南美食合成猜菜"]';
/* 图鉴总数与示例菜谱都取自数据源，菜谱增删后不再需要改用例。 */
const UNLOCKED_IDS = RECIPES.slice(0, 2).map(recipe => recipe.id);

test('猜菜路由内嵌独立页面，隐藏常驻探索栏且不加载三维层', async ({ page }) => {
  const threeRequests = [];
  page.on('request', request => { if (/\/assets\/three-/.test(request.url())) threeRequests.push(request.url()); });
  await page.goto('/#food-quiz');
  await expect(page.locator('body')).toHaveClass(/is-food-quiz/);
  await expect(page.locator(FRAME)).toBeVisible();
  await expect(page.frameLocator(FRAME).locator('h1')).toHaveText('岭南美食合成猜菜');
  await expect(page.locator('#lingnan-hud-root')).toBeHidden();
  await expect(page.locator('.atlas3d-host')).toHaveCount(0);
  expect(threeRequests).toEqual([]);
});

test('猜菜页内没有美食地图死链，返回链接让顶层窗口回到文化路线', async ({ page }) => {
  await page.goto('/#food-quiz');
  const frame = page.frameLocator(FRAME);
  await expect(frame.locator('a[href*="food-map"]')).toHaveCount(0);
  const back = frame.getByRole('link', { name: /返回文化路线/ });
  await expect(back).toHaveAttribute('target', '_top');
  await back.click();
  await expect(page).toHaveURL(/#route$/);
  await expect(page.locator('[data-h5-page="route"]')).toBeVisible();
});

test('我的探索显示猜菜成绩与图鉴', async ({ page }) => {
  await page.addInitScript((ids) => {
    localStorage.setItem('lingnan-food-quiz-highscore', '360');
    localStorage.setItem('lingnan-food-quiz-unlocked', JSON.stringify(ids));
  }, UNLOCKED_IDS);
  await page.goto('/#me');
  const card = page.locator('.regions-folio .field-blank').filter({ hasText: '美食合成猜菜' });
  await expect(card).toContainText('最佳成绩 360 分');
  await expect(card).toContainText('已解锁 ' + UNLOCKED_IDS.length + ' / ' + RECIPES.length + ' 道');
  await expect(card.getByRole('link', { name: /再玩一局/ })).toHaveAttribute('href', '#food-quiz');
});

test('没有猜菜记录时给出空态与开始入口', async ({ page }) => {
  await page.goto('/#me');
  const card = page.locator('.regions-folio .field-blank').filter({ hasText: '美食合成猜菜' });
  await expect(card).toContainText('还没有猜菜记录。');
  await expect(card.getByRole('link', { name: /开始猜菜/ })).toHaveAttribute('href', '#food-quiz');
});
