import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { createApiServer } from '../../backend/server.js';

// 仅替换上游模型，浏览器和课堂后端走实际请求与资料校验。
test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
let model, api;
const messages = [];
async function listen(server) {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return 'http://127.0.0.1:' + server.address().port;
}
test.beforeAll(async () => {
  model = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const { messages: turns } = JSON.parse(body);
    messages.push(turns);
    const content = JSON.stringify({
      comment: '你提到了' + turns[1].content,
      next: '哪些细节支持这个想法？', refs: [1],
    });
    res.end(JSON.stringify({choices: [{finish_reason: 'stop', message: {content}}]}));
  });
  process.env.LINGNAN_AI_URL = await listen(model) + '/chat/completions';
  process.env.LINGNAN_AI_KEY = 'test-only';
  process.env.LINGNAN_AI_MODEL = 'class-test';
  api = createApiServer();
  await listen(api);
});
test.afterAll(() => {
  api?.close();
  model?.close();
});
test.beforeEach(async ({ page }) => {
  messages.length = 0;
  await page.route('**/api/learning-ai', route => route.continue({
    url: 'http://127.0.0.1:' + api.address().port + '/api/learning-ai',
  }));
});

async function send(page) {
  const panel = page.locator('dialog.learning-ai');
  await panel.locator('.ai-send').click();
  await expect(panel.locator('section')).toContainText('哪些细节');
  await panel.locator('summary').click();
  await expect(panel.locator('details b')).toBeVisible();
}

test('手记仅有一个 AI答疑入口，常见问题不联网，主动提交后可核对资料', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await page.locator('[data-study-open="task"]').click();
  await expect(page.locator('.station-book .ai-guide')).toHaveCount(0);
  await page.getByRole('button', { name: 'AI答疑' }).click();
  await page.locator('[data-qa-suggest]').first().click();
  await expect(page.locator('#qa-result')).toContainText('课程解答');
  expect(messages).toHaveLength(0);
  await page.locator('#qa-input').fill('英歌槌有什么用途？');
  await page.locator('#qa-form button').click();
  await expect(page.locator('#qa-result details')).toContainText('非物质文化遗产');
  expect(messages).toHaveLength(1);
});

test('向导按文化场景切换，点击示例不发送，引用可查', async ({ page }) => {
  for (const [path, source] of [
    ['home','文化地图 · 三地探索'],
    ['region/region-hk','香港'], ['culture/kejia','客家文化'], ['topics/food','鱼饭'],
    ['explore/guangzhou','恩宁路'], ['building/chen-clan-entrance-hall','正门厅'],
    ['workshop','工艺美术'], ['food-quiz','鱼饭'],
  ]) {
    await page.goto('/?map=svg#' + path);
    if (path.startsWith('explore/')) {
      await page.locator('.gz-explore .handle').click();
      await expect(page.locator('.book .ai-guide')).toBeVisible();
    }
    if (path.startsWith('building/')) await page.locator('[data-gz-notes]').click();
    const embedded = path === 'workshop' || path === 'food-quiz';
    const view = embedded ? page.frameLocator('iframe') : page;
    if (path === 'workshop') await view.locator('#workshop-opening button').click();
    const guide = view.locator('.ai-guide');
    await expect(guide.locator('.ai-portrait')).toHaveAttribute('src', /xiaofan-avatar.svg/);
    await guide.click();
    const portraitPath = path === 'home' ? 'xiaofan.svg' : 'xiaofan-avatar.svg';
    await expect(page.locator('.learning-ai .ai-head .ai-portrait')).toHaveAttribute(
      'src', new URL('/assets/ai-guide/' + portraitPath, page.url()).href);
    const count = messages.length;
    await page.locator('.ai-sample').click();
    expect(messages).toHaveLength(count);
    await send(page);
    await expect(page.locator('.learning-ai details')).toContainText(source);
    await page.locator('.ai-sample').click();
    await expect(page.locator('.learning-ai section')).toBeEmpty();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.learning-ai')).toHaveCount(0);
    await expect(guide).toBeFocused();
    if (path === 'food-quiz') {
      await page.frameLocator('.food-quiz-frame').locator('#btn-start').click();
      await expect(guide).toHaveCount(0);
    }
  }
});

test('首页地图向导在桌面和手机均可提问，关闭后可缩放地图', async ({ page }) => {
  await page.goto('/');
  for (const [width, height] of [[1440, 900], [1024, 768], [360, 740], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const guide = page.getByRole('button', { name: 'AI 向导' });
    await expect(guide).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.n-tools')).toBeInViewport({ ratio: 1 });
    await guide.click();
    await page.locator('.ai-sample').click();
    await send(page);
    await expect(page.locator('.learning-ai details')).toContainText('墩头蓝工坊');
    await page.keyboard.press('Escape');
    await expect(guide).toBeFocused();
    await page.locator('[data-map-action="zoom-in"]').click();
    await expect(page.locator('#atlas-zoom')).not.toHaveText('100%');
    await page.locator('[data-map-action="reset"]').click();
  }
});

test('窄屏建筑手记可点选、提交和收起，导航不截获操作', async ({ page }) => {
  for (const [width, height] of [[360, 740], [375, 667], [390, 844], [844, 390], [900, 650]]) {
    await page.setViewportSize({ width, height });
    for (const [station, answer] of [['arcade-typical', 1], ['chen-clan-entrance-hall', 2]]) {
      const hash = '#building/' + station;
      await page.goto('/?map=svg' + hash);
      const guide = page.locator('.station-book .ai-guide');
      await expect(guide).toBeHidden();
      await page.locator('[data-gz-notes]').click();
      await expect(guide).toBeInViewport({ ratio: 1 });
      const nav = await page.locator('.gz-station-nav').boundingBox();
      expect(nav.y + nav.height).toBeLessThanOrEqual(62);
      const option = page.locator('[data-gz-opt="' + answer + '"]');
      await option.click();
      await expect(option).toHaveAttribute('aria-checked', 'true');
      await page.locator('[data-gz-quiz-submit]').click();
      await expect(page.locator('#gz-quiz')).toHaveAttribute('data-result', 'right');
      await page.locator('[data-gz-fold]').click();
      await expect(guide).toBeHidden();
      await expect(page.locator('dialog.learning-ai')).toHaveCount(0);
      expect(new URL(page.url()).hash).toBe(hash);
    }
  }
});

test('从河源进入工坊和食桌时，窄屏顶栏为完整工序和正文留出空间', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?map=svg#explore/heyuan');
  await page.locator('.local .pin').click();
  const workshop = page.frameLocator('.workshop-frame');
  await workshop.locator('#workshop-opening button').click();
  await expect(workshop.locator('.masthead-inner .ai-guide')).toBeInViewport({ ratio: 1 });
  const gap = await workshop.locator('.workshop-nav').evaluate(nav =>
    nav.closest('header').getBoundingClientRect().bottom - nav.getBoundingClientRect().bottom);
  expect(gap).toBeGreaterThanOrEqual(0);
  await workshop.locator('.back-to-site').click();
  await page.locator('.food .pin').click();
  await page.locator('.food a').click();
  const table = page.frameLocator('.food-quiz-frame');
  await expect(table.locator('.back-map')).toHaveAccessibleName('返回河源 · 地方饮食');
  for (const [width, height] of [[320, 568], [540, 360], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const clear = await table.locator('.ai-guide').evaluate(guide => {
      const box = guide.getBoundingClientRect();
      return [...document.querySelectorAll('.tea,.journal')].every(el => {
        const rect = el.getBoundingClientRect();
        return box.right <= rect.left || box.bottom <= rect.top;
      });
    });
    expect(clear).toBe(true);
  }
});

test('食桌更换工具栏时向导随幕切换，玩法弹窗不受遮挡', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.clock.install();
  await page.goto('/?map=svg#food-quiz');
  const table = page.frameLocator('.food-quiz-frame');
  const guide = table.locator('.table-actions .ai-guide');
  await expect(guide).toBeInViewport({ ratio: 1 });
  await table.locator('[data-act=help]').click();
  await table.locator('dialog.rules .primary').click();
  await table.locator('#btn-start').click();
  await expect(guide).toHaveCount(0);
  await page.clock.fastForward(61000);
  await expect(guide).toBeInViewport({ ratio: 1 });
  await table.locator('[data-act=gallery]').click();
  await guide.click();
  await expect(page.locator('dialog.learning-ai')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(guide).toBeFocused();
});

test('建筑草稿点评不代写也不提交，返回后可继续编辑', async ({ page }) => {
  await page.goto('/?map=svg#route/route-gz-architecture/compare');
  const input = page.locator('#gz-compare-text');
  const draft = '两站都有柱子。<img src=x>';
  await input.fill(draft);
  await page.locator('.ai-review').click();
  expect(messages).toHaveLength(0);
  await send(page);
  expect(messages[0][1].content).toBe(draft);
  const images = page.locator('.learning-ai img');
  await expect(images).toHaveCount(1);
  await expect(images).toHaveAttribute('src', new URL('/assets/ai-guide/xiaofan-avatar.svg', page.url()).href);
  await page.locator('.ai-back').click();
  await expect(input).toHaveValue(draft);
  await expect(page.locator('[data-arch-compare-submit]')).toHaveText('暂存对比笔记');
  expect(await page.evaluate(() => localStorage.getItem('lingnan-notes'))).toBeFalsy();
  await page.locator('.ai-review').click();
  await page.evaluate(() => {
    const channel = new BroadcastChannel('lingnan-clear-drafts');
    channel.postMessage('clear');
    channel.close();
  });
  await expect(page.locator('dialog.learning-ai')).toHaveCount(0);
  await expect(input).toHaveValue('');
  expect(messages).toHaveLength(1);
});

test('英歌手记、我的探索及路线笔记只发送选中的文字', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-team');
  await page.locator('[data-study-open]:visible').filter({hasText:'学习手记'}).click();
  await page.locator('[data-study-page="note"]').click();
  await page.locator('#note-text').fill('锣鼓是配合的线索');
  await page.locator('.ai-review').click();
  await send(page);
  await page.locator('.ai-back').click();
  await page.locator('[data-note]').click();
  await page.goto('/?map=svg#me');
  await page.locator('.ai-review').click();
  await expect(page.locator('#ai-text')).toHaveValue('锣鼓是配合的线索');
  await send(page);
  await page.locator('.ai-back').click();
  await page.locator('[data-note-edit]').click();
  await page.locator('#edit-note-text').fill('再听吆喝声');
  await page.locator('.ai-review').click();
  await send(page);
  expect(messages.at(-1)[1].content).toBe('再听吆喝声');
  await page.locator('.ai-back').click();
  await page.locator('[data-note-save]').click();
  await expect(page.locator('.ai-review')).toHaveCount(1);
  await page.goto('/?map=svg#route/route-yingge-before');
  await page.locator('[data-trip-open="notes"]').click();
  await page.locator('#note-text').fill('排练时要注意队伍节奏');
  await page.locator('.ai-review').click();
  await send(page);
  expect(messages.at(-1)[1].content).toBe('排练时要注意队伍节奏');
});
