/* v0.3.1 现行界面证据截图（交接文档 §5/§6-10：历史 CDP 截图早于源码改动，本套件补齐）。
   仅经 `npm run evidence` 运行；产物入库 原型/验证/v0.3.1回归/。 */
import { test, expect } from '@playwright/test';

const DIR = '验证/v0.3.1回归';

async function shot(page, name) {
  /* 整页截图前把懒加载图强制 eager 并等全部加载完成——
     native lazy 只加载视口附近图片，fullPage 截图会把视口外图块截成空白 */
  await page.evaluate(() => {
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
  });
  await page.waitForFunction(() => Array.from(document.images).every((img) => img.complete), null, { timeout: 8000 }).catch(() => {});
  /* 等 View Transitions 柔转（0.18s）结束后再截，避免截到交叉渐变 */
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${DIR}/${name}`, fullPage: true });
}

test('现行界面证据截图（首页/主题/路线/场景/答疑/我的探索）', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.home-sample h2')).toContainText('一盅两件');
  await shot(page, '01-首页.png');

  await page.getByText('展开方言表达卡').click();
  await expect(page.locator('.home-sample .fact b').filter({ hasText: '说话人' })).toBeVisible();
  await shot(page, '02-首页-展开方言卡.png');

  await page.goto('/#topics');
  await expect(page.getByText('地方饮食')).toBeVisible();
  await shot(page, '03-主题索引.png');

  await page.goto('/#route/route-food-street');
  await expect(page.locator('h1')).toContainText('街巷里的味道');
  await shot(page, '04-第二条路线.png');

  await page.goto('/#scene/scene-gz-tea');
  await expect(page.locator('.language')).toBeVisible();
  await shot(page, '05-场景页-读音对照.png');

  await page.locator('.qa-suggest-btn').first().click();
  await expect(page.locator('#qa-result')).toContainText('来源');
  await shot(page, '06-场景页-答疑.png');

  /* 造少量真实记录后截「我的探索」 */
  await page.locator('#done').click();
  await page.locator('aside button[data-fav]').click();
  await page.locator('#note-text').fill('想记住搭台供桌的细节。');
  await page.locator('aside button[data-note]').click();
  await page.goto('/#me');
  await expect(page.locator('h1')).toContainText('我的探索');
  await shot(page, '07-我的探索.png');
});
