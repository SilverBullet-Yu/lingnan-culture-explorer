/* 桌面学习主线预览（design-preview/h5-learning-game.html）答题状态回归测试。
   运行：node --test tests/unit/desktop-preview-answer.test.mjs
   浏览器：本机 Edge（channel msedge），直接以 file:// 打开本地预览页，不启动任何共享服务、不新增依赖。
   覆盖：
   1. 解释关答对后改选错误，必须重新判定，不能进入迁移关；
   2. 解释关改选往返后重新判定，进入迁移关只发放一次经验；
   3. 迁移关答对后改选错误，不得保留旧成功状态，也不得错误完成主线；
   4. 正确路径可完成主线，奖励（XP / 岭南币）只发放一次；
   5. 独立预览不进入正式构建入口。 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const previewUrl = pathToFileURL(fileURLToPath(new URL('../../design-preview/h5-learning-game.html', import.meta.url))).href;

let browser;
let page;

before(async () => {
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
});

after(async () => {
  if (browser) await browser.close();
});

const openPreview = () => page.goto(previewUrl);
const activeView = () => page.$eval('.view.active', el => el.id);
const xp = () => page.$eval('#xp', el => el.textContent.trim());
const coins = () => page.$eval('#coins', el => el.textContent.trim());
const feedback = sel => page.$eval(sel, el => el.textContent);
const disabled = sel => page.$eval(sel, el => el.disabled);

/* 走到解释关：地图 → 观察热点 → 进入解释任务 */
async function gotoExplain() {
  await page.locator('#enter').click();
  await page.locator('#hotspot').click();
  await page.locator('#observe-next').click();
  assert.equal(await activeView(), 'stage2');
}

/* 走到迁移关并展开迁移选项 */
async function gotoTransfer() {
  await gotoExplain();
  await page.locator('#stage2 .choice[data-answer="right"]').click();
  await page.locator('#explain-submit').click();
  await page.locator('#explain-submit').click();
  assert.equal(await activeView(), 'stage3');
  await page.locator('#market-hotspot').click();
  await page.locator('#transfer-next').click();
}

test('解释关答对后改选错误，必须重新判定且不能进入迁移关', async () => {
  await openPreview();
  await gotoExplain();
  await page.locator('#stage2 .choice[data-answer="right"]').click();
  await page.locator('#explain-submit').click();
  assert.equal(await activeView(), 'stage2');
  assert.match(await feedback('#explain-feedback'), /解释成立/);
  await page.locator('#stage2 .choice[data-answer="wrong"]').click();
  await page.locator('#explain-submit').click();
  assert.equal(await activeView(), 'stage2', '改选错误后必须停留在解释关');
  assert.doesNotMatch(await feedback('#explain-feedback'), /解释成立/, '旧的成功判定不得保留');
  assert.equal(await xp(), '10', '未进入迁移关不得发放 +10 XP');
});

test('解释关改选往返后重新判定，进入迁移关只发放一次经验', async () => {
  await openPreview();
  await gotoExplain();
  await page.locator('#stage2 .choice[data-answer="right"]').click();
  await page.locator('#explain-submit').click();
  await page.locator('#stage2 .choice[data-answer="wrong"]').click();
  await page.locator('#explain-submit').click();
  assert.equal(await activeView(), 'stage2', '改选错误后必须重新判定');
  assert.equal(await xp(), '10', '判定为错误时不发放经验');
  await page.locator('#stage2 .choice[data-answer="right"]').click();
  await page.locator('#explain-submit').click();
  assert.equal(await activeView(), 'stage2', '重新答对先给出成立判定');
  assert.match(await feedback('#explain-feedback'), /解释成立/);
  await page.locator('#explain-submit').click();
  assert.equal(await activeView(), 'stage3', '重新答对后可进入迁移关');
  assert.equal(await xp(), '20', '进入迁移关只发放一次 +10 XP');
});

test('迁移关答对后改选错误，不得保留旧成功状态并错误完成主线', async () => {
  await openPreview();
  await gotoTransfer();
  await page.locator('#stage3 .choice[data-transfer="right"]').click();
  await page.locator('#transfer-submit').click();
  assert.equal(await disabled('#finish'), false, '答对后应开放完成主线入口');
  await page.locator('#stage3 .choice[data-transfer="wrong"]').click();
  await page.locator('#transfer-submit').click();
  assert.equal(await disabled('#finish'), true, '改选错误后必须收回完成主线入口');
  assert.doesNotMatch(await feedback('#transfer-feedback'), /迁移成功/, '旧的成功判定不得保留');
  assert.equal(await activeView(), 'stage3', '不得错误进入完成页');
  assert.equal(await coins(), '120', '未完成主线不得发放岭南币');
  await page.evaluate(() => document.getElementById('finish').click());
  assert.equal(await activeView(), 'stage3', '改选错误后点击完成不得进入完成页');
  assert.equal(await coins(), '120', '改选错误后点击完成不得发放奖励');
});

test('正确路径可完成主线，奖励只发放一次', async () => {
  await openPreview();
  await gotoTransfer();
  await page.locator('#stage3 .choice[data-transfer="right"]').click();
  await page.locator('#transfer-submit').click();
  await page.locator('#finish').click();
  assert.equal(await activeView(), 'complete');
  assert.equal(await xp(), '30', '正确路径合计 30 XP');
  assert.equal(await coins(), '150', '正确路径合计发放 30 岭南币');
  await page.locator('#back').click();
  await page.locator('#gz').click();
  assert.equal(await activeView(), 'complete');
  assert.equal(await xp(), '30', '重复进入不得重复发放经验');
  assert.equal(await coins(), '150', '重复进入不得重复发放岭南币');
});

test('独立预览不进正式构建入口', () => {
  const cfg = readFileSync(new URL('../../vite.config.js', import.meta.url), 'utf8');
  assert.doesNotMatch(cfg, /design-preview/, 'design-preview/ 不得进入 Vite 正式构建入口');
});
