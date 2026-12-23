/* 现行界面证据截图（正式图文路线：1 条 / 3 个场景；全站：5 个必做站）。
   仅由截图专用配置选中；每次写入独立目录，不覆盖历史截图。 */
import { mkdir, mkdtemp } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';

async function shot(page, dir, name) {
  /* 整页截图前把懒加载图强制 eager 并等全部加载完成——
     native lazy 只加载视口附近图片，fullPage 截图会把视口外图块截成空白 */
  await page.evaluate(() => {
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
  });
  await page.waitForFunction(() => Array.from(document.images).every((img) => img.complete), null, { timeout: 8000 }).catch(() => {});
  /* 等 View Transitions 柔转（0.18s）结束后再截，避免截到交叉渐变 */
  await page.waitForTimeout(300);
  // 地图在独立滚动的弹窗中，截取当前视口，避免把下层图录拼入画面。
  const map = page.locator('.guide-atlas[open] #replica-map');
  const inAtlas = await map.isVisible();
  if (inAtlas) await expect(map).toBeInViewport({ ratio: 0.99 });
  await page.screenshot({ path: join(dir, name), fullPage: !inAtlas });
}

test('现行界面证据截图（首页/主题/路线/场景/答疑/我的探索/三维地图）', async ({ page }) => {
  const parent = process.env.LINGNAN_EVIDENCE_ROOT
    ? resolve(process.env.LINGNAN_EVIDENCE_ROOT)
    : fileURLToPath(new URL('../../backups/证据截图/', import.meta.url));
  await mkdir(parent, { recursive: true });
  const dir = await mkdtemp(join(parent, '主站-'));
  await page.goto('/');
  await expect(page.locator('.immersive-home .home-paper-map')).toBeVisible();
  await shot(page, dir, '01-首页.png');

  await page.getByRole('button', { name: '普宁 · 英歌', exact: true }).press('Enter');
  await expect(page.locator('.gz-explore.cs .local .pin')).toHaveText('民俗文化');
  await shot(page, dir, '02-潮汕实景-普宁英歌.png');

  await page.goto('/#topics');
  await expect(page.locator('h1')).toHaveText('岭南图录');
  await expect(page.locator('.guide-tabs [aria-current="page"]')).toHaveText('主题');
  await shot(page, dir, '03-主题索引.png');

  await page.goto('/#route/route-yingge-before');
  await expect(page.locator('h1')).toContainText('英歌上场前');
  await shot(page, dir, '04-潮汕路线.png');

  await page.goto('/#scene/scene-cz-yingge-legacy');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('排练与传承');
  await page.locator('[data-study-open="understanding"]').click();
  const openPage = key => page.locator(`[data-study-page="${key}"]`).click();
  await openPage('sound');
  const sound = page.locator('#yg-sound .journal-sound');
  await expect(sound.locator('.phrase-meaning')).toContainText('普通话释义');
  await expect(sound.locator('audio[data-audio-kind="phrase"]')).toHaveCount(1);
  await shot(page, dir, '05-场景页-声音手记.png');

  await openPage('qa');
  await page.locator('.qa-suggest-btn').first().click();
  await expect(page.locator('#qa-result.good p')).toHaveText(/.+/);
  await expect(page.locator('#qa-result')).not.toContainText('来源');
  await shot(page, dir, '06-场景页-答疑.png');

  /* 按当前门槛完成当前场景：提交理解动作即完成 */
  await openPage('understanding');
  await page.locator('#scene-interaction [data-understanding]').first().click();
  await page.locator('[data-understanding-submit]').click();
  await expect(page.locator('[data-scene-completion]')).toContainText('已完成');
  await openPage('note');
  const favorite = page.locator('[data-fav="scene-cz-yingge-legacy"]');
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('textbox', { name: '场景笔记' }).fill('队员通过反复排练熟悉节奏、站位和动作。');
  const save = page.locator('[data-note="scene-cz-yingge-legacy"]');
  await save.click();
  await expect(save).toHaveText('更新笔记');
  await page.goto('/#me');
  await expect(page.locator('h1')).toContainText('我的探索');
  await shot(page, dir, '07-我的探索.png');

  /* 08 三维地图：完整地图页悬停广州（原生 Raycaster 拾取） */
  await page.setViewportSize({ width: 1600, height: 1200 });
  await page.goto('/#atlas');
  await page.waitForFunction(() => window.__atlas3dInfo?.().frames > 0, null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.locator('#replica-map').waitFor({ state: 'attached' });
  await page.locator('#replica-map').scrollIntoViewIfNeeded();
  const gz = await page.evaluate(() => window.__atlas3dProject('广州'));
  expect(gz, '应能投影广州的城市锚点').not.toBeNull();
  await page.mouse.move(gz[0], gz[1]);
  await expect(page.locator('#atlas-hover-label')).toHaveText('广州 · 进入学习');
  await shot(page, dir, '08-三维地图-悬停广州.png');

  /* 09 进度地形：写入正式图文三站进度 → 潮汕路线的潮州地块抬高提亮 */
  await page.evaluate(() => {
    localStorage.setItem('lingnan-progress', JSON.stringify({
      'scene-cz-yingge-role': { done: true, at: '2026-11-15T10:05:00.000Z' },
      'scene-cz-yingge-team': { done: true, at: '2026-11-15T10:10:00.000Z' },
      'scene-cz-yingge-legacy': { done: true, at: '2026-11-15T10:15:00.000Z' },
    }));
    localStorage.setItem('lingnan-route-completed', JSON.stringify({ 'route-yingge-before': '2026-11-15T10:25:00.000Z' }));
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__atlas3dInfo?.().frames > 0, null, { timeout: 30000 });
  await expect.poll(() => page.evaluate(() => window.__atlas3dCityHeight('潮州')), { timeout: 15000 }).toBeGreaterThan(1.3);
  await shot(page, dir, '09-三维地图-进度地形.png');

  /* 10 二维降级对照：?map=svg 强制回到原 SVG 地图 */
  await page.goto('/?map=svg#atlas', { waitUntil: 'load' });
  await page.waitForTimeout(2200);
  await shot(page, dir, '10-二维降级对照.png');
});
