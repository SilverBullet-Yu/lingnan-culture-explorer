import { test, expect } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });
// 同一组媒体用例顺序使用浏览器的音频输出。
test.describe.configure({ mode: 'default' });

async function openPlayer(page) {
  await page.locator('.bgm-button').click();
  await expect(page.locator('#bgm-panel')).toBeVisible();
}

async function go(page, hash, selector) {
  await page.evaluate(value => { location.hash = value; }, hash);
  await expect(page.locator(selector).first()).toBeVisible();
}

test('初始音量、真实音频轮播、跨页续播与场景让声', async ({ page }) => {
  test.setTimeout(45000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // 只记录实际播放的元素，保留浏览器原生解码、播放和结束事件。
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.endsWith('/liyue.mp3')) window.music = this;
      return play.call(this);
    };
  });
  await page.goto('/?map=svg#home');
  await openPlayer(page);
  const toggle = page.locator('#bgm-panel [role=switch]');
  const slider = page.locator('#bgm-volume');
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await expect(slider).toHaveValue('50');
  const time = () => page.evaluate(() => window.music.currentTime);
  const paused = () => page.evaluate(() => window.music.paused);
  await expect.poll(time).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.music.volume)).toBe(0.5);
  await slider.fill('27');
  expect(await page.evaluate(() => window.music.volume)).toBe(0.27);
  await expect(page.locator('#bgm-panel output')).toHaveText('27%');
  for (const name of ['genshin-main-theme.mp3', 'liyue.mp3']) {
    await page.evaluate(() => { window.music.currentTime = window.music.duration - 0.4; });
    await expect.poll(() => page.evaluate(() => window.music.currentSrc)).toContain(name);
    await expect.poll(time).toBeGreaterThan(0);
    expect(await paused()).toBe(false);
  }
  await page.evaluate(() => { window.music.currentTime = 16; });
  await go(page, 'explore/guangzhou', '.gz-explore');
  await expect.poll(time).toBeGreaterThan(16);
  await go(page, 'scene/scene-cz-yingge-role', '.yg-bar');
  await expect.poll(paused).toBe(true);
  const stop = await time();
  await openPlayer(page);
  await expect(page.locator('#bgm-panel p')).toContainText('场景音效优先');
  await go(page, 'workshop', '.workshop-frame');
  expect(await paused()).toBe(true);
  expect(await time()).toBeCloseTo(stop, 1);
  await go(page, 'food-quiz', '.food-quiz-frame');
  await expect.poll(time).toBeGreaterThan(stop);
  await go(page, 'home', '.immersive-home');
  await openPlayer(page);
  await expect(slider).toHaveValue('27');
  await toggle.click();
  await go(page, 'workshop', '.workshop-frame');
  await go(page, 'home', '.immersive-home');
  expect(await paused()).toBe(true);
  expect(errors).toEqual([]);
});

for (const route of ['home', 'food-quiz']) {
  test(route + ' 自动播放被拦截后保持开启，首次操作恢复播放', async ({ page }) => {
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this.src.endsWith('/liyue.mp3') && !navigator.userActivation.hasBeenActive) {
          return Promise.reject(new DOMException('需要用户操作', 'NotAllowedError'));
        }
        return play.call(this);
      };
    });
    await page.goto('/?map=svg#' + route);
    const view = route === 'home' ? page : page.frameLocator('.food-quiz-frame');
    await expect(view.locator('#bgm-panel p')).toContainText('点击页面后播放');
    await expect(view.locator('#bgm-panel [role=switch]')).toHaveAttribute('aria-checked', 'true');
    await openPlayer(view);
    await expect(view.locator('#bgm-panel p')).toContainText('正在播放');
  });
}

test('音乐在录音播放时暂停，结束后恢复', async ({ page }) => {
  await page.goto('/?map=svg#me');
  await openPlayer(page);
  const status = page.locator('#bgm-panel p');
  await expect(status).toContainText('正在播放');
  await page.evaluate(async () => {
    const sample = new Audio('./assets/audio/phrase-cz-01.mp3');
    sample.id = 'sample';
    document.body.append(sample);
    await sample.play();
  });
  await expect(status).toContainText('已暂停');
  await page.locator('#sample').evaluate(sample => sample.pause());
  await expect(status).toContainText('正在播放');
});

test('桌面各页面可以操作音乐开关和音量', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/?map=svg#home');
  for (const [route, selector] of [
    ['home', '.immersive-home'], ['regions', '.guide-book'], ['explore/heyuan', '.gz-explore'],
    ['route/route-gz-architecture', '.trip-page'], ['building/arcade-typical', '.gz-building'],
    ['scene/scene-cz-yingge-legacy', '.yg-bar'], ['food-quiz', '.food-quiz-frame'], ['atlas', '.guide-atlas'],
  ]) {
    await go(page, route, selector);
    const view = route === 'food-quiz' ? page.frameLocator(selector) : page;
    await expect(view.locator('.bgm-button')).toBeInViewport({ratio:0.95});
    await openPlayer(view);
    await expect(view.locator('#bgm-volume')).toBeInViewport({ratio:0.95});
    await view.locator('#bgm-volume').fill('40');
    await expect(view.locator('#bgm-panel output')).toHaveText('40%');
    await page.keyboard.press('Escape');
    await expect(view.locator('#bgm-panel')).toBeHidden();
    expect(new URL(page.url()).hash).toBe('#' + route);
  }
});

for (const [city, name] of [['guangzhou', '广州'], ['chaoshan', '潮汕'], ['heyuan', '河源']]) {
  test(name + '食桌四幕的音乐纸签避开返回、计分和正文，离桌保留音量', async ({ page }) => {
    await page.clock.install();
    await page.goto('/?map=svg#explore/' + city);
    await page.locator('.food .pin').click();
    await page.locator('.food a').click();
    const table = page.frameLocator('.food-quiz-frame');
    const music = table.locator('.bgm-button');
    await expect(table.locator('.back-map')).toHaveText('返回' + name + ' · 地方饮食');
    async function checkScene(scene) {
      await expect(table.locator(scene)).toBeVisible();
      for (const [width, height] of [[2560,1440], [1920,1080], [1920,960], [1366,768], [1280,720], [1536,864], [3440,1440]]) {
        await page.setViewportSize({ width, height });
        const errors = await music.evaluate(button => {
          const box = button.getBoundingClientRect();
          const back = document.querySelector('.back').getBoundingClientRect();
          const issues = [];
          if (box.left - back.right < 7 || box.top !== back.top || box.height !== back.height) issues.push('纸签错位');
          if (box.right > innerWidth || box.bottom > innerHeight) issues.push('超出视口');
          for (const el of document.querySelectorAll('.stats,.print,.served,.spread,.journal,.tea')) {
            const r = el.getBoundingClientRect();
            if (r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top) issues.push(el.className);
          }
          return issues;
        });
        expect(errors, scene + ' ' + width + '×' + height).toEqual([]);
      }
      await openPlayer(table);
      await expect(table.locator('#bgm-volume')).toBeInViewport({ ratio: 1 });
      await table.locator('#bgm-volume').fill('32');
      await page.keyboard.press('Escape');
      await expect(table.locator('#bgm-panel')).toBeHidden();
    }
    await checkScene('.start');
    await table.locator('#btn-start').click();
    await table.locator('.bag button').first().click();
    await checkScene('.playing');
    await page.clock.fastForward(61000);
    await checkScene('.result');
    await table.locator('[data-act=gallery]').click();
    await checkScene('.gallery');
    await table.locator('.back-map').click();
    await expect(page.locator('.food .pin')).toBeFocused();
    await openPlayer(page);
    await expect(page.locator('#bgm-volume')).toHaveValue('32');
    await page.locator('#bgm-volume').fill('47');
    await expect(page.locator('#bgm-panel output')).toHaveText('47%');
    await expect(page.locator('#bgm-panel p')).toContainText('正在播放');
    await page.locator('#bgm-panel [role=switch]').click();
    await expect(page.locator('#bgm-panel p')).toContainText('已关闭');
    await page.locator('#bgm-panel [role=switch]').click();
    await expect(page.locator('.bgm-button')).toHaveClass(/bgm-on/);
  });
}

test('音乐加载失败可以重试，静音滑块不更改开关', async ({page}) => {
  await page.route('**/audio/liyue.mp3', route => route.abort(), { times: 1 });
  await page.goto('/?map=svg#home');
  await openPlayer(page);
  const toggle = page.locator('#bgm-panel [role=switch]');
  const status = page.locator('#bgm-panel p');
  await expect(status).toContainText('加载失败');
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await toggle.click();
  await expect(status).toContainText('正在播放');
  await page.locator('#bgm-volume').fill('0');
  await expect(status).toContainText('已静音');
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
});
