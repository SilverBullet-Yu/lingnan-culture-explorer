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
  await page.locator('[data-study-open="task"]').click();
  await expect(page.locator('#task-card')).toBeVisible();
}

async function selectPage(page, key) {
  const tab = page.locator('[data-study-page="' + key + '"]');
  await tab.click();
  await expect(tab).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-study-view="' + key + '"]')).toBeVisible();
  await expect(page.locator('[data-study-view]:visible')).toHaveCount(1);
}

test('三个图文场景共用实景页、站序导航与五页学习手记', async ({ page }) => {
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
    await expect(desk.locator('[data-study-page]')).toHaveText(['文化任务', '资料', '跟读', '笔记', 'AI答疑']);
    await expect(desk.locator('audio[data-audio-kind="required"]')).toHaveCount(0);
    await expect(desk.locator('.quiz')).toHaveCount(1);
    await expect(desk.locator('[data-scene-next]')).toHaveCount(1);
    for (const key of ['task', 'story', 'sound', 'note', 'qa']) await selectPage(page, key);
  }
});

test('首屏保留观察提示，读资料查看场景并展开现场信息', async ({ page }) => {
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
  await more.locator('summary').click();
  await expect(more.locator('.journal-facts')).toBeVisible();
  await expect(more.locator('audio')).toHaveCount(0);
  await expect(more).not.toContainText('环境声');
});

test('正式控件各就各位且唯一，不重复也不缺失', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
  const desk = page.locator('.scene-journal');
  for (const sel of [
    '[data-scene-status]', '#task-card', '#task-submit', '#task-result',
    '#qa-form', '#qa-input', '#qa-result', '.qa-suggest',
    '#note-text', '[data-note]', '[data-rec]', '#rec-status', '#rec-result', '.rec-playback',
    '.phrase-meaning', 'audio[data-audio-kind="phrase"]',
  ]) {
    await expect(desk.locator(sel)).toHaveCount(1);
  }
  await expect(desk.locator('[role="radiogroup"]')).toHaveCount(1);
  await expect(desk.locator('#task-card [data-a]')).toHaveCount(3);
  await expect(desk.locator('[data-fav]')).toHaveCount(3);
  expect(await desk.locator('[data-qa-suggest]').count()).toBeGreaterThan(0);
  await expect(desk.locator('[data-rec-act="compare"]')).toHaveCount(1);
});

test('文化任务、读音与释义取自正式种子数据', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
  await openStudy(page);
  await expect(page.locator('#task-card .q')).toHaveText('学校希望下一届新生也能接上这支英歌队。哪种安排最能把队员之间的配合传下去？');
  await expect(page.locator('#task-card .option').first()).toHaveText('整理历届队服和双槌，请新生轮流讲解展品');
  await expect(page.locator('#task-card .option').nth(1)).toHaveText('请队员分组带练，定期合排并轮流带新人');
  await selectPage(page, 'sound');
  await expect(page.locator('.phrase-meaning')).toContainText('普通话释义：潮汕地区的一种集体舞蹈');
  await expect(page.locator('.reading')).toContainText('êng1 go1 bhu2');
});

test('提交文化任务就地更新场景状态并保留笔记草稿', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await openStudy(page);
  await selectPage(page, 'note');
  await expect(page.locator('#note-text')).toBeVisible();
  await page.locator('#note-text').fill('尚未保存的线索');
  await selectPage(page, 'task');
  await page.evaluate(() => { window.__keep = document.querySelector('#note-text'); });
  await page.locator('#task-card [data-a="2"]').click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('回答正确');
  await expect(page.locator('[data-scene-status]')).toContainText('已完成');
  await expect(page.locator('[data-scene-next]')).toHaveAttribute('href', '#scene/scene-cz-yingge-team');
  await selectPage(page, 'note');
  await expect(page.locator('#note-text')).toHaveValue('尚未保存的线索');
  expect(await page.evaluate(() => window.__keep === document.querySelector('#note-text'))).toBe(true);
});

test('笔记与收藏正常保存，跟读只显示普通话释义', async ({ page }) => {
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
  await expect(page.locator('#phrase-lang')).toHaveCount(0);
  await expect(page.locator('.phrase-meaning')).toContainText('普通话释义');
  await selectPage(page, 'note');
  await page.locator('[data-fav="scene-cz-yingge-role"]').click();
  await expect(page.locator('[data-fav="scene-cz-yingge-role"]')).toHaveAttribute('aria-pressed', 'true');
});

test('手记默认打开文化任务，选择未提交时保持未完成', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-cz-yingge-role');
  await openStudy(page);
  await expect(page.locator('[data-study-page="task"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#task-submit')).toBeEnabled();
  await page.locator('#task-card [data-a="2"]').click();
  await expect(page.locator('[data-scene-status]')).toContainText('未完成');
  await expect(page.locator('[data-scene-next]')).toBeHidden();
  await expect(page.locator('#task-result')).toBeHidden();
});

test('首次访问 /task 深链即可聚焦题目并作答', async ({ page }) => {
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
  await expect(page.locator('[data-study-open="task"]')).toBeInViewport({ ratio: 1 });
  await openStudy(page);
  await selectPage(page, 'task');
  await expect(page.locator('#task-card')).toBeVisible();
  await selectPage(page, 'qa');
  await expect(page.locator('#qa-card')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);
});
