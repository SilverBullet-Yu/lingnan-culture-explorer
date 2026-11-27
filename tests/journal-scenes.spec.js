import { test, expect } from '@playwright/test';

/* 桌面手记 · 场景页
   版式对照 design-preview/desktop-route-journal.html（.scenehead/.navigator/.field/.fieldnotes/.quiz），
   但内容与控件必须是正式产品那一套：真实种子数据、真实事件委托、真实完成逻辑，
   不移植预览里的示例文案与示例逻辑。
   访问测试配置提供的 baseURL；既可在开发服务运行，也可在隔离生产产物运行。 */

const SCENES = [
  ['scene-gz-qilou', '骑楼柱廊'],
  ['scene-gz-xiguan', '西关茶楼'],
  ['scene-gz-street', '街区变迁'],
  ['scene-cz-yingge-role', '角色与装备'],
  ['scene-cz-yingge-team', '声音与协作'],
  ['scene-cz-yingge-legacy', '排练与传承'],
];

test.use({
  viewport: { width: 1366, height: 768 },
  reducedMotion: 'reduce',
});

test('六个场景还原手记版式：场景头、导航、现场、声音与理解、路线任务', async ({ page }) => {
  for (const [id, short] of SCENES) {
    await page.goto('/?map=svg#scene/' + id);
    const desk = page.locator('.jdesk');
    await expect(desk.locator('.scenehead')).toHaveCount(1);
    await expect(desk.locator('.scenehead h1')).toHaveCount(1);
    await expect(desk.locator('.navigator a')).toHaveCount(3);
    await expect(desk.locator('.navigator [aria-current]')).toHaveCount(1);
    await expect(desk.locator('.navigator [aria-current]')).toContainText(short);
    await expect(desk.locator('.field')).toHaveCount(1);
    await expect(desk.locator('.field .specimen img')).toHaveCount(1);
    await expect(desk.locator('.field .eyewitness')).toHaveCount(1);
    await expect(desk.locator('.fieldnotes article')).toHaveCount(2);
    await expect(desk.locator('.quiz')).toHaveCount(1);
    await expect(desk.locator('.endcap')).toHaveCount(1);
  }
});

test('首屏收敛：观察问题与已读按钮留在首屏，出处与环境声收进可展开详情', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-gz-qilou');
  const witness = page.locator('.jdesk .eyewitness');
  await expect(witness.locator('.observe')).toBeInViewport();
  await expect(witness.locator('[data-scene-read]')).toBeInViewport();
  const more = witness.locator('details.journal-more');
  await expect(more).toHaveCount(1);
  await expect(more.locator('.journal-facts')).toBeHidden();
  await expect(more.locator('.journal-source')).toBeHidden();
  await expect(more.locator('.sound')).toBeHidden();
  await more.locator('summary').click();
  await expect(more.locator('.journal-facts')).toBeVisible();
  await expect(more.locator('.journal-source')).toBeVisible();
  await expect(more.locator('.sound')).toBeVisible();
});

test('正式控件各就各位且唯一，不重复也不缺失', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-gz-qilou');
  const desk = page.locator('.jdesk');
  for (const sel of [
    '[data-scene-read]', '[data-scene-fallback]',
    '[data-step-state="read"]', '[data-step-state="interaction"]', '[data-step-state="audio"]',
    '[data-scene-status]', '[data-scene-completion]',
    '#scene-interaction', '#task-card', '#task-submit', '#task-result',
    '#qa-form', '#qa-input', '#qa-result', '.qa-suggest',
    '#note-text', '[data-note]', '[data-rec]', '#rec-status', '#rec-result', '.rec-playback',
    '#phrase-lang', '.phrase-meaning', 'audio[data-audio-kind="phrase"]', 'audio[data-audio-kind="required"]',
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
  await page.goto('/?map=svg#scene/scene-gz-street');
  await expect(page.locator('#scene-interaction .q')).toHaveText('关于恩宁路街区的变化，下面哪一句是材料里可以核实的事实，而不是个人感受？');
  await expect(page.locator('#scene-interaction [data-understanding="0"]')).toHaveText(/修旧如旧/);
  await expect(page.locator('#task-card .option').first()).toHaveText('拆掉老骑楼，整体重建商业街');
  await expect(page.locator('#task-card .option').nth(1)).toHaveText(/修旧如旧/);
  await expect(page.locator('.phrase-meaning')).toContainText('普通话释义');
  await expect(page.locator('.reading')).toContainText('hou2 tai2');
});

test('就地更新：确认已读、提交理解、替代声音都不整页重渲', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-gz-xiguan');
  await expect(page.locator('#note-text')).toBeVisible();
  await page.evaluate(() => { window.__keep = document.querySelector('#note-text'); });
  await page.locator('[data-scene-read]').click();
  await expect(page.locator('[data-step-state="read"]')).toHaveText('已完成');
  await expect(page.locator('[data-scene-read]')).toBeDisabled();
  await page.locator('[data-understanding="0"]').click();
  await page.locator('[data-understanding-submit]').click();
  await expect(page.locator('[data-step-state="interaction"]')).toContainText('正确');
  await page.locator('[data-scene-fallback]').click();
  await expect(page.locator('[data-step-state="audio"]')).toContainText('替代');
  expect(await page.evaluate(() => window.__keep === document.querySelector('#note-text'))).toBe(true);
});

test('笔记、收藏与释义切换沿用正式逻辑并存到本机', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-gz-qilou');
  await page.locator('#note-text').fill('柱廊下的雨伞');
  await page.locator('[data-note]').click();
  await expect(page.locator('[data-note]')).toHaveText('更新笔记');
  await page.reload();
  await expect(page.locator('#note-text')).toHaveValue('柱廊下的雨伞');
  await page.locator('#phrase-lang').click();
  await expect(page.locator('.phrase-meaning')).toContainText('Meaning');
  await page.locator('[data-fav="scene-gz-qilou"]').click();
  await expect(page.locator('[data-fav="scene-gz-qilou"]')).toHaveAttribute('aria-pressed', 'true');
});

test('路线任务未解锁时禁用，并说明还差几个场景', async ({ page }) => {
  await page.goto('/?map=svg#scene/scene-gz-qilou');
  await expect(page.locator('#task-submit')).toBeDisabled();
  await expect(page.locator('#task-card .muted').first()).toContainText('完成本路线');
});

test('三站完成后解锁任务；/task 深链聚焦题目并可作答', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lingnan-progress', JSON.stringify({
      'scene-gz-qilou': true, 'scene-gz-xiguan': true, 'scene-gz-street': true,
    }));
  });
  await page.goto('/?map=svg#scene/scene-gz-qilou/task');
  await expect(page.locator('#task-submit')).toBeEnabled();
  await expect(page.locator('#task-card')).toBeFocused();
  await page.locator('#task-card [data-a="0"]').click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('你的选择');
});

test('手机仍用原场景页，不出现手记版式', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?map=svg#scene/scene-gz-qilou');
  await expect(page.locator('.jdesk')).toHaveCount(0);
  await expect(page.locator('.scenehead')).toHaveCount(0);
  await expect(page.locator('#app .scene-cover')).toHaveCount(1);
  await expect(page.locator('#task-card')).toHaveCount(1);
  await expect(page.locator('#qa-card')).toHaveCount(1);
});
