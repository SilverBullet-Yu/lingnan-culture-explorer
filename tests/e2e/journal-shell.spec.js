import { test, expect } from '@playwright/test';
const pages = ['scene/scene-cz-yingge-role', 'scene/scene-cz-yingge-team', 'scene/scene-cz-yingge-legacy'];
test('桌面场景可查看行程与站点进度，返回地图后从顶栏进入我的探索', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  for (const [i, path] of pages.entries()) {
    await page.goto('/?map=svg#' + path);
    await expect(page.locator('.scene-journal h1')).toHaveCount(1);
    await expect(page.locator('.lingnan-hud')).toBeHidden();
    const summary = page.locator('.yg-stations summary');
    await expect(summary).toContainText('第 ' + (i + 1) + ' 站 · 共 3 站');
    await summary.click();
    await expect(page.locator('.navigator [aria-current]')).toHaveAttribute('href', '#' + path);
  }
  await page.getByRole('link', { name: '查看行程' }).click();
  await expect(page.locator('.trip-main h1')).toHaveText('英歌上场前');
  await expect(page.locator('.trip-bar [data-trip-count]')).toHaveText('0 / 3');
  await expect(page.locator('.scene-journal')).toHaveCount(0);
  await page.locator('.trip-bar a').click();
  await expect(page).toHaveURL(/#home$/);
  await page.locator('#lh-profile-btn').click();
  await expect(page).toHaveURL(/#me$/);
  await expect(page.locator('#regions-heading')).toHaveText('我的探索');
  for (const path of ['home', 'regions', 'topics/architecture', 'scene/no-such-scene']) {
    await page.goto('/?map=svg#' + path);
    await expect(page.locator('#app h1').first()).toBeVisible();
    await expect(page.locator('.lingnan-hud')).toBeVisible();
    await expect(page.locator('.scene-journal, .trip-page')).toHaveCount(0);
  }
});
test('桌面正式页保留已有笔记收藏，并可在场景录音后到我的探索回放管理', async ({ page }) => {
  const sid = 'scene-cz-yingge-legacy';
  await page.goto('/?map=svg#home');
  await page.locator('.immersive-home').waitFor();
  await page.evaluate(id => {
    localStorage.setItem('lingnan-notes', JSON.stringify({ [id]: { text: '来自旧版的观察笔记', at: '2026-11-25T10:00:00Z' } }));
    localStorage.setItem('lingnan-favorites', JSON.stringify([id]));
  }, sid);
  await page.reload();
  await page.goto('/?map=svg#scene/' + sid);
  await page.getByRole('button', { name: '学习手记' }).click();
  await page.locator('[data-study-page="note"]').click();
  await expect(page.locator('[data-fav="' + sid + '"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#note-text')).toHaveValue('来自旧版的观察笔记');
  await page.locator('[data-study-page="sound"]').click();
  const toggle = page.locator('[data-rec-act="toggle"]');
  await toggle.click();
  await expect(toggle).toContainText('停止录音', { timeout: 15000 });
  await expect(page.locator('#rec-status')).toContainText('00:01', { timeout: 6000 });
  await toggle.click();
  await page.locator('[data-rec-act="save"]').click();
  await expect(page.locator('#rec-status')).toContainText('已保存');
  await page.locator('[data-study-close]').click();
  await page.locator('.yg-back').click();
  await page.locator('#lh-profile-btn').click();
  await expect(page.locator('#regions-heading')).toHaveText('我的探索');
  await page.reload();
  await expect(page.locator('#takes-list [data-take-act="play"]')).toBeVisible();
  await expect(page.locator('#fav-count')).toHaveText('1');
  await expect(page.getByText('来自旧版的观察笔记', { exact: true }).first()).toBeVisible();
  await page.locator('#takes-list [data-take-act="play"]').click();
  await expect(page.locator('#takes-list [data-take-act="play"]')).toContainText('暂停');
  page.once('dialog', d => d.accept());
  await page.locator('#takes-list [data-take-act="del"]').click();
  await expect(page.locator('#takes-list [data-take-act="play"]')).toHaveCount(0);
});
for (const [width, height] of [[1280, 800], [1920, 1080]]) {
  test(`连续点击跟读对比只串播一次，离开页面后不再启动旧录音（${width}）`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
    await page.getByRole('button', { name: '学习手记' }).click();
    await page.locator('[data-study-page="sound"]').click();
    const toggle = page.locator('[data-rec-act="toggle"]');
    await toggle.click();
    await expect(page.locator('#rec-status')).toContainText('00:01', { timeout: 15000 });
    await toggle.click();
    const compare = page.locator('[data-rec-act="compare"]');
    await expect(compare).toBeVisible();

    // 保留原声节点，在切页后模拟迟到的结束事件，避免依赖音频时长。
    await page.evaluate(() => {
      const original = document.querySelector('audio[data-audio-kind="phrase"]');
      const calls = [];
      original.play = async () => { calls.push('原声'); };
      document.querySelector('.rec-playback').play = async () => { calls.push('跟读'); };
      window.comparisonProbe = { original, calls };
    });
    const finish = () => page.evaluate(() => {
      const { original, calls } = window.comparisonProbe;
      original.dispatchEvent(new Event('ended'));
      return calls;
    });
    await compare.click();
    await compare.click();
    expect(await page.evaluate(() => window.comparisonProbe.calls)).toEqual(['原声', '原声']);
    expect(await finish()).toEqual(['原声', '原声', '跟读']);

    await compare.click();
    await expect(page.locator('#rec-status')).toContainText('正在播放原声');
    await page.goto('/?map=svg#me');
    await expect(page.locator('#takes-list')).toBeAttached();
    expect(await finish()).toEqual(['原声', '原声', '跟读', '原声']);
  });
}

test('笔记本路线索引显示常驻 HUD 而非详情页框', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/?map=svg#route');
  await expect(page.locator('.lingnan-hud')).toBeVisible();
  await expect(page.locator('.guide-tabs [aria-current]')).toHaveText('路线');
  await expect(page.locator('.scene-journal, .trip-page')).toHaveCount(0);
});
