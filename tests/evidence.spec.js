/* v0.4.0 现行界面证据截图（交接文档 §5/§6-10）。
   仅经 `npm run evidence` 运行；产物入库 原型/验证/v0.4.0回归/。
   v0.4 起默认呈现为三维地图（镜头即路由），末尾补三维专属状态与二维降级对照。 */
import { test, expect } from '@playwright/test';

const DIR = '验证/v0.4.0回归';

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

test('现行界面证据截图（首页/主题/路线/场景/答疑/我的探索/三维地图）', async ({ page }) => {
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

  /* 08 三维地图：首页悬停广州 → 插画贴纸卡（原生 Raycaster 拾取） */
  await page.goto('/');
  await page.waitForFunction('document.documentElement.classList.contains("atlas3d-on")', { timeout: 30000 });
  await page.waitForTimeout(2500);
  const gz = await page.evaluate(() => (window.__atlas3dProject ? window.__atlas3dProject('广州') : null));
  if (gz) {
    await page.mouse.move(gz[0], gz[1], { steps: 8 });
    await page.waitForTimeout(900);
  }
  await shot(page, '08-三维地图-首页悬停贴纸卡.png');

  /* 09 进度地形：写入本机进度 → 对应城市地块抬高提亮（方案 5） */
  await page.evaluate(() => {
    localStorage.setItem('lingnan-progress', JSON.stringify({
      'scene-gz-tea': { done: true, at: '2026-11-04T10:00:00.000Z' },
      'scene-gz-arcade': { done: true, at: '2026-11-04T10:05:00.000Z' },
      'scene-gz-bye': { done: true, at: '2026-11-04T10:10:00.000Z' },
      'scene-fs-market': { done: true, at: '2026-11-04T10:15:00.000Z' },
      'scene-cz-gongfu': { done: true, at: '2026-11-04T10:20:00.000Z' },
    }));
    localStorage.setItem('lingnan-route-completed', JSON.stringify({ 'route-food-street': '2026-11-04T10:25:00.000Z' }));
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction('document.documentElement.classList.contains("atlas3d-on")', { timeout: 30000 });
  await page.waitForTimeout(3000);
  await shot(page, '09-三维地图-进度地形.png');

  /* 10 二维降级对照：?map=svg 强制回到原 SVG 地图 */
  await page.goto('/?map=svg', { waitUntil: 'load' });
  await page.waitForTimeout(2200);
  await shot(page, '10-二维降级对照.png');
});
