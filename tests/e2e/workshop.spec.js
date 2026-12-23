/* 墩头蓝织染工坊接入：路由内嵌独立页面、外壳豁免、返回链接与「我的探索」记录区。 */
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const FRAME = 'iframe[title="墩头蓝织染工坊"]';

test('工坊路由内嵌独立页面，隐藏常驻探索栏且不加载三维层', async ({ page }) => {
  const threeRequests = [];
  page.on('request', request => { if (/\/assets\/three-/.test(request.url())) threeRequests.push(request.url()); });
  /* 固定后端不可用：工坊页按设计显示「暂未连接」，不弹开场层，页面结构照常渲染 */
  await page.route('**/api/workshop', route => route.abort());
  await page.goto('/#workshop');
  await expect(page.locator('body')).toHaveClass(/is-workshop/);
  await expect(page.locator(FRAME)).toBeVisible();
  const frame = page.frameLocator(FRAME);
  await expect(frame.locator('#workshop-title')).toBeVisible();
  await expect(frame.locator('#action-hint')).toContainText('工作坊暂未连接');
  await expect(page.locator('#lingnan-hud-root')).toBeHidden();
  await expect(page.locator('.atlas3d-host')).toHaveCount(0);
  expect(threeRequests).toEqual([]);
  await expect(frame.locator('a.back-to-site')).toHaveAttribute('target', '_top');
  await expect(frame.locator('a.back-to-site')).toHaveAttribute('href', /#home$/);
});

for (const [route, frame] of [['workshop', FRAME], ['food-quiz', '.food-quiz-frame']]) {
  test(`${route} 内嵌体验不被同源学习记录写入重启`, async ({ page }) => {
    await page.goto('/?map=svg#' + route);
    await expect(page.locator(frame)).toBeVisible();
    const kept = await page.evaluate(async selector => {
      const original = document.querySelector(selector);
      const received = new Promise(resolve => window.addEventListener('storage', resolve, { once: true }));
      original.contentWindow.localStorage.setItem('lingnan-food-quiz-highscore', '150');
      await received;
      return original.isConnected;
    }, frame);
    expect(kept).toBe(true);
  });
}

test('从首页进入工坊后不再执行首页的三维预热', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    window.requestIdleCallback = callback => { window.idleWork = callback; return 1; };
  });
  const requests = [];
  page.on('request', r => { if (/\/assets\/three-/.test(r.url())) requests.push(r.url()); });
  await page.goto('/#home');
  await expect(page.locator('.immersive-home')).toBeVisible();
  await page.clock.fastForward(6000);
  await page.goto('/#workshop');
  await expect(page.locator(FRAME)).toBeVisible();
  await page.evaluate(async () => { await window.idleWork(); });
  expect(requests).toEqual([]);
});

test('直接打开工坊时返回地图', async ({ page }) => {
  await page.route('**/api/workshop', route => route.abort());
  await page.goto('/#workshop');
  await page.frameLocator(FRAME).locator('a.back-to-site').click();
  await expect(page).toHaveURL(/#home$/);
  await expect(page.locator('.immersive-home')).toBeVisible();
});

for (const retry of [false, true]) {
  test(retry ? '保存响应无法解析且同步失败时保持锁定，手动同步不重发' : '保存响应丢失时锁定修改并自动同步，不重发', async ({ page }) => {
    const posts = [];
    let reads = 0;
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    const state = {
      revision: 1, rows: ['cotton'], dips: 0, motifs: [], batchCount: 1,
      color: '#eee1c9', settings: { rowCount: 12, undyedColor: '#eee1c9' },
    };
    await page.route('**/api/workshop', async route => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        posts.push(body.revision);
        state.rows.push(body.yarn);
        state.revision++;
        if (posts.length === 1) return retry ? route.fulfill({ body: '{' }) : route.abort();
      } else if (++reads === 2) {
        await pending;
        if (retry) return route.fulfill({ status: 503 });
      }
      await route.fulfill({ json: { ...state, serverTime: Date.now() } });
    });
    await page.goto('/workshop/index.html#weave');
    const action = page.locator('#workshop-action');
    const reset = page.locator('#reset-button');
    await expect(page.locator('#stage-count')).toHaveText('1 / 12 行');
    await action.click();
    try {
      await expect.poll(() => reads).toBe(2);
      await expect(action).toBeDisabled();
      await expect(reset).toBeDisabled();
    } finally {
      release();
    }
    if (retry) {
      await expect(action).toHaveText('重新同步');
      await expect(reset).toBeDisabled();
      await expect(page.locator('input[name=yarn]').first()).toBeDisabled();
      await reset.dispatchEvent('click');
      await action.click();
    }
    await expect(page.locator('#action-hint')).toContainText('核对');
    await expect(page.locator('#stage-count')).toHaveText('2 / 12 行');
    await expect(reset).toBeEnabled();
    expect(reads).toBe(retry ? 3 : 2);
    expect(posts).toEqual([1]);
    await action.click();
    await expect(page.locator('#stage-count')).toHaveText('3 / 12 行');
    expect(posts).toEqual([1, 2]);
  });
}

test('我的探索显示工坊作品数据', async ({ page }) => {
  await page.route('**/api/workshop', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      revision: 3,
      rows: ['indigo', 'cotton', 'indigo'],
      dips: 2,
      dyeDepth: 0.42,
      motifs: [{ id: 'layer-1', motif: 'basic-1' }],
      hung: true,
      settings: { rowCount: 12, maxDips: 3 },
    }),
  }));
  await page.goto('/#me');
  const card = page.locator('#workshop-record');
  await expect(card).toContainText('已织 3 / 12 行');
  await expect(card).toContainText('浸染 2 / 3 次');
  await expect(card).toContainText('色深 42%');
  await expect(card).toContainText('纹样 1 个');
  await expect(card).toContainText('已晾挂');
});

test('工坊读取失败时给出实义文案', async ({ page }) => {
  await page.route('**/api/workshop', route => route.abort());
  await page.goto('/#me');
  await expect(page.locator('#workshop-record')).toContainText('工坊作品读取失败');
});

test('导出在工坊读取失败时写明失败，不静默省略', async ({ page }) => {
  await page.route('**/api/workshop', route => route.abort());
  await page.addInitScript(() => localStorage.setItem('lingnan-food-quiz-highscore', '120'));
  await page.goto('/#me');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export-journal').click(),
  ]);
  const markdown = await readFile(await download.path(), 'utf8');
  expect(markdown).toContain('## 美食合成猜菜');
  expect(markdown).toContain('## 墩头蓝织染工坊');
  expect(markdown).toContain('未能读取工坊记录，请稍后重新导出。');
  expect(markdown).not.toContain('后端未运行');
});

test('清除全部时工坊重置失败会明确告知', async ({ page }) => {
  await page.route('**/api/workshop', route => route.abort());
  await page.addInitScript(() => localStorage.setItem('lingnan-food-quiz-highscore', '120'));
  await page.goto('/#me');
  await page.locator('#clear-all').click();
  const prompt = page.locator('.journey-confirm');
  await expect(prompt).toContainText('墩头蓝工坊的作品');
  await prompt.locator('[value=accept]').click();
  await expect(prompt).toContainText('墩头蓝工坊的作品未能清除');
  await prompt.locator('[value=accept]').click();
  await expect(prompt).toHaveCount(0);
});
