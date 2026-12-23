import { test, expect } from '@playwright/test';

const SCENES = [
  ['scene-cz-yingge-role', '角色与装备'],
  ['scene-cz-yingge-team', '声音与协作'],
  ['scene-cz-yingge-legacy', '排练与传承'],
];

test.use({
  viewport: { width: 1366, height: 768 },
  reducedMotion: 'reduce',
});

async function openStudy(page) {
  await page.getByRole('button', { name: '学习手记' }).click();
  await expect(page.locator('#scene-interaction')).toBeVisible();
}

async function selectPage(page, key) {
  const tab = page.locator('[data-study-page="' + key + '"]');
  await tab.click();
  await expect(tab).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-study-view="' + key + '"]')).toBeVisible();
  await expect(page.locator('[data-study-view]:visible')).toHaveCount(1);
}

test('三个图文场景共用实景页、站序导航与六页学习手记', async ({ page }) => {
  for (const [id, short] of SCENES) {
    await page.goto('/?map=svg#scene/' + id);
    const desk = page.locator('[data-scene-study="' + id + '"]');
    await expect(desk.locator('.yg-prompt h1')).toHaveText(short);
    await expect(desk.locator('.yg-photo')).toBeInViewport();
    await expect.poll(() => desk.locator('.yg-photo').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await desk.locator('.yg-stations summary').click();
    await expect(desk.locator('.navigator a[href^="#scene/"]')).toHaveCount(SCENES.length);
    await expect(desk.locator('.navigator [aria-current]')).toHaveCount(1);
    await expect(desk.locator('.navigator [aria-current]')).toContainText(short);
    await expect(desk.locator('.navigator [aria-current]')).toHaveAttribute('href', '#scene/' + id);
    await expect(desk.getByRole('link', { name: '查看行程' })).toHaveAttribute('href', '#route/route-yingge-before');
    await page.keyboard.press('Escape');
    await expect(desk.locator('.yg-stations summary')).toBeFocused();
    await openStudy(page);
    await expect(desk.locator('[data-study-page]')).toHaveText(['理解题', '文化任务', '资料', '跟读', '笔记', '答疑']);
    await expect(desk.locator('audio[data-audio-kind="required"]')).toHaveCount(0);
    await expect(desk.locator('.quiz')).toHaveCount(1);
    await expect(desk.locator('[data-scene-next]')).toHaveCount(1);
    for (const key of ['task', 'story', 'sound', 'note', 'qa']) await selectPage(page, key);
  }
});

test('首屏保留观察提示，读资料查看场景并展开现场信息与环境声', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await expect(page.locator('.yg-prompt p')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.yg-credit')).toBeInViewport();
  await expect(page.locator('#scene-study')).toBeHidden();
  await page.getByRole('button', { name: '读资料' }).click();
  const story = page.locator('[data-study-view="story"]');
  await expect(story.locator('.yg-reading')).toBeVisible();
  await expect(story).toContainText('脸谱、头饰与双槌');
  await expect(story).not.toContainText(/摄影学会|待授权|来源：/);
  const more = story.locator('details.journal-more');
  await expect(more.locator('.journal-facts')).toBeHidden();
  await expect(more.locator('[data-audio-player]')).toBeHidden();
  await more.locator('summary').click();
  await expect(more.locator('.journal-facts')).toBeVisible();
  await expect(more.locator('[data-audio-player]')).toBeVisible();
  await expect(more).toContainText('环境声为合成示意');
});

test('正式控件各就各位且唯一，不重复也不缺失', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
  const desk = page.locator('.scene-journal');
  for (const sel of [
    '[data-step-state="interaction"]',
    '[data-scene-status]', '[data-scene-completion]',
    '#scene-interaction', '#task-card', '#task-submit', '#task-result',
    '#qa-form', '#qa-input', '#qa-result', '.qa-suggest',
    '#note-text', '[data-note]', '[data-rec]', '#rec-status', '#rec-result', '.rec-playback',
    '#phrase-lang', '.phrase-meaning', 'audio[data-audio-kind="phrase"]',
  ]) {
    await expect(desk.locator(sel)).toHaveCount(1);
  }
  await expect(desk.locator('[data-understanding]')).toHaveCount(3);
  await expect(desk.locator('#task-card [data-a]')).toHaveCount(3);
  await expect(desk.locator('[data-fav]')).toHaveCount(3);
  expect(await desk.locator('[data-qa-suggest]').count()).toBeGreaterThan(0);
  await expect(desk.locator('[data-rec-act="compare"]')).toHaveCount(1);
});

test('理解动作、读音与释义取自正式种子数据，不是预览示例', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
  await openStudy(page);
  await expect(page.locator('#scene-interaction .q')).toHaveText('队员怎样做，能让英歌的动作与配合继续传下去？');
  await expect(page.locator('#scene-interaction [data-understanding="0"]')).toHaveText('队员持续学习、排练并参与表演');
  await selectPage(page, 'task');
  await expect(page.locator('#task-card .option').first()).toHaveText('整理历届队服和双槌，请新生轮流讲解展品');
  await expect(page.locator('#task-card .option').nth(1)).toHaveText('请队员分组带练，定期合排并轮流带新人');
  await selectPage(page, 'sound');
  await expect(page.locator('.phrase-meaning')).toContainText('普通话释义：喝茶；请用茶');
  await expect(page.locator('.reading')).toContainText('ziah8 dê5');
});

test('就地更新：提交理解动作完成场景并解锁任务，不整页重渲', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await openStudy(page);
  await selectPage(page, 'note');
  await expect(page.locator('#note-text')).toBeVisible();
  await page.locator('#note-text').fill('尚未保存的线索');
  await selectPage(page, 'understanding');
  await page.evaluate(() => { window.__keep = document.querySelector('#note-text'); });
  await page.locator('[data-understanding="0"]').click();
  await page.locator('[data-understanding-submit]').click();
  await expect(page.locator('[data-step-state="interaction"]')).toContainText('正确');
  await expect(page.locator('[data-scene-status]')).toContainText('已完成');
  await page.locator('[data-study-continue]').click();
  await expect(page.locator('#task-submit')).toBeVisible();
  await expect(page.locator('#task-submit')).toBeEnabled();
  await selectPage(page, 'note');
  await expect(page.locator('#note-text')).toHaveValue('尚未保存的线索');
  expect(await page.evaluate(() => window.__keep === document.querySelector('#note-text'))).toBe(true);
});

test('笔记、收藏与释义切换沿用正式逻辑并存到本机', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await openStudy(page);
  await selectPage(page, 'note');
  await page.locator('#note-text').fill('排练时怎样保持队形');
  await page.locator('[data-note]').click();
  await expect(page.locator('[data-note]')).toHaveText('更新笔记');
  await page.reload();
  await openStudy(page);
  await selectPage(page, 'note');
  await expect(page.locator('#note-text')).toHaveValue('排练时怎样保持队形');
  await selectPage(page, 'sound');
  await page.locator('#phrase-lang').click();
  await expect(page.locator('.phrase-meaning')).toContainText('Meaning');
  await selectPage(page, 'note');
  await page.locator('[data-fav="scene-cz-yingge-role"]').click();
  await expect(page.locator('[data-fav="scene-cz-yingge-role"]')).toHaveAttribute('aria-pressed', 'true');
});

test('路线任务未解锁时禁用，并提示先提交本场景理解动作', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await openStudy(page);
  await selectPage(page, 'task');
  await expect(page.locator('#task-submit')).toBeDisabled();
  await expect(page.locator('#task-card .muted').first()).toContainText('提交本场景理解动作后开放');
});

test('本站完成后，/task 深链聚焦题目并可作答', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lingnan-progress', JSON.stringify({
      'scene-cz-yingge-role': true,
    }));
  });
  await page.goto('/?map=svg#scene/scene-cz-yingge-role/task');
  await expect(page.locator('#task-submit')).toBeEnabled();
  await expect(page.locator('#task-card')).toBeFocused();
  await page.locator('#task-card [data-a="2"]').click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('你的选择');
  await expect(page.locator('#task-result')).toContainText('回答正确');
});

test('笔记本窗口的站点、任务与答疑均能使用', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await expect(page.locator('.lingnan-hud')).toBeHidden();
  await expect(page.locator('.yg-prompt h1')).toBeInViewport();
  await expect(page.locator('.yg-photo')).toBeInViewport();
  await expect(page.locator('[data-study-open=understanding]')).toBeInViewport({ ratio: 1 });
  await openStudy(page);
  await selectPage(page, 'task');
  await expect(page.locator('#task-card')).toBeVisible();
  await selectPage(page, 'qa');
  await expect(page.locator('#qa-card')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);
});
