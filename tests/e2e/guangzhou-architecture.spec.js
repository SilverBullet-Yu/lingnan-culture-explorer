import { test, expect } from '@playwright/test';

const viewerPath = /\/architecture\/chen-clan-entrance-hall\/index\.html$/;
const buildingHash = '#building/chen-clan-entrance-hall';
const arcadeBuildingHash = '#building/arcade-typical';
const pageUrl = hash => '?map=svg' + hash;
const progress = page => page.evaluate(() => Object.fromEntries(Object.keys(localStorage)
  .filter(key => key.startsWith('lingnan-') && key !== 'lingnan-trace').sort().map(key => [key, localStorage.getItem(key)])));

test('广州分类承接两个案例，3D 可拆解并返回，不改记录', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  const requests = [];
  page.on('request', request => { if (viewerPath.test(request.url())) requests.push(request.url()); });
  await page.goto(pageUrl('#regions'));
  const journal = page.locator('#regions-journal');
  const guangzhou = journal.getByRole('link', { name: /进入广州/ });
  await expect(guangzhou).toHaveAttribute('href', '#region/region-gz');
  await guangzhou.press('Enter');
  await page.getByRole('link',{name:/查看建筑文化路线/}).press('Enter');
  const entry=page.locator('.gz-stops a[href="'+buildingHash+'"]');
  await expect(entry).toBeVisible();
  expect(requests).toHaveLength(0);
  const before = await progress(page);
  await entry.press('Enter');
  await expect(page.getByRole('heading', { name: '陈家祠正门厅', exact: true })).toBeFocused();
  const frame = page.frameLocator('iframe[title="陈家祠正门厅三维模型"]');
  const slider = frame.getByRole('slider', { name: '拆解结构' });
  await expect(slider).toBeEnabled({ timeout: 15000 });
  expect(requests).toHaveLength(1);
  await slider.press('End');
  await expect(frame.locator('#status')).toContainText('不代表施工顺序');
  await slider.press('Home');
  await expect(frame.locator('#status')).toContainText('完整外观');
  await page.getByText('查看观察线索', { exact: true }).click();
  await expect(page.getByText('屋面与山墙不是同一个构件', { exact: false })).toBeVisible();
  await page.getByRole('link', { name: /返回建筑路线/ }).press('Enter');
  await expect(entry).toBeFocused();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(await progress(page)).toEqual(before);

});

test('恩宁路 142、140 号双跨版保留原深链，三视角可观察与拆解', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto(pageUrl('#region/region-gz'));
  await page.getByRole('link',{name:/查看建筑文化路线/}).click();
  const entry=page.locator('.gz-stops a[href="'+arcadeBuildingHash+'"]');
  const cards=page.locator('.gz-stops .gz-tile');
  const photos=[['恩宁路骑楼街段日间实拍',1263,947],['陈家祠首进正门厅日间实拍',1440,810]];
  for(const [i,[alt,width,height]] of photos.entries()){
    const photo=cards.nth(i).getByRole('img',{name:alt,exact:true});
    await expect(photo).toBeVisible();
    await expect.poll(()=>photo.evaluate(img=>[img.naturalWidth,img.naturalHeight])).toEqual([width,height]);
  }
  await expect(cards.nth(0).locator('figcaption')).toContainText('非特定门牌');
  await expect(cards.nth(1).locator('figcaption')).toContainText('CC BY-SA 4.0');
  await entry.click();
  await expect(page).toHaveURL(/#building\/arcade-typical$/);
  await expect(page.getByRole('heading', { name: '恩宁路 142、140 号骑楼', exact: true })).toBeFocused();
  await expect(page.locator('.gz-evidence')).toContainText('非测绘复原');
  const frame = page.frameLocator('iframe[title="恩宁路 142、140 号骑楼三维模型"]');
  const slider=frame.getByRole('slider',{name:'拆解结构'});
  await expect(slider).toBeEnabled({ timeout: 15000 });
  await expect(frame.getByRole('button',{name:'街道斜视'})).toHaveAttribute('aria-pressed','true');
  for(const view of ['正面对照','沿廊看店']){
    const button=frame.getByRole('button',{name:view});
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed','true');
  }
  await slider.press('End');
  await expect(frame.locator('#state')).toContainText('不代表实际施工顺序');
  await frame.getByRole('button',{name:'复位'}).click();
  await expect(slider).toHaveValue('0');
  await expect(frame.getByRole('button',{name:'街道斜视'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('link', { name: /返回建筑路线/ }).click();
  await expect(page).toHaveURL(/#route\/route-gz-architecture$/);
  await expect(entry).toBeVisible();
});

test('双跨静态页可加载，退役骑楼静态页不再分发', async ({ request }) => {
  for(const file of ['index.html','cover.webp']){
    const retired=await request.get('/architecture/arcade-typical/'+file,{headers:{Accept:'application/octet-stream'}});
    expect(retired.status()).toBe(404);
  }
  const response = await request.get('/architecture/arcade-enning-142-140/index.html');
  expect(response.ok()).toBeTruthy();
  const html=await response.text();
  expect(html).toContain('data-view="walk"');
  expect(html).not.toContain('<!-- VIEWER_SCRIPT -->');
});

test('旧深链保留观察记录，骑楼窄屏显示同版模型图', async ({ page }) => {
  await page.addInitScript(()=>localStorage.setItem('lingnan-progress',JSON.stringify({'route-gz-architecture:arcade-typical':{done:true,at:'2026-12-01'}})));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(pageUrl(arcadeBuildingHash));
  await expect(page.getByRole('button',{name:'本站已观察'})).toBeDisabled();
  const figure=page.getByRole('img', { name: '恩宁路骑楼正面：左 142 号，右 140 号' });
  await expect(figure).toBeVisible();
  await expect.poll(()=>figure.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('[data-gz-stage] iframe')).toHaveCount(0);
  await expect(page.locator('[data-gz-status]')).toHaveText('窄屏使用图文观察；请参照下方模型图。');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('双跨模型无法绘制时立即回退到同版模型图', async ({ page }) => {
  await page.route('**/architecture/arcade-enning-142-140/index.html',route=>route.fulfill({
    contentType:'text/html; charset=utf-8',body:'<p id="loading">无法绘制 3D 模型。</p><input id="slider" disabled>',
  }));
  await page.goto(pageUrl(arcadeBuildingHash));
  await expect(page.locator('[data-gz-status]')).toHaveText('3D 无法使用，已切换到图文观察。');
  await expect(page.getByRole('img',{name:'恩宁路骑楼正面：左 142 号，右 140 号'})).toBeVisible();
  await expect(page.locator('[data-gz-stage] iframe')).toHaveCount(0);
});

test('旧骑楼详情裸链接进入广州分类且不增加后退记录',async({page})=>{
  await page.goto(pageUrl('#route'));
  await expect(page.getByRole('heading',{name:'文化路线',exact:true})).toBeVisible();
  await page.evaluate(()=>{location.hash='#route/route-arcade-market';});
  await expect(page).toHaveURL(new RegExp('map=svg#region/region-gz$'));
  await expect(page.getByRole('heading',{name:'广州文化路线',exact:true})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#route$/);
});

test('窄屏直达默认图文，可刷新和返回', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(pageUrl(buildingHash));
  await expect(page.getByRole('heading', { name: '陈家祠正门厅', exact: true })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  for (const name of ['正门厅完整态', '正门厅拆解态']) {
    const image = page.getByRole('img', { name, exact: true });
    await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.reload();
  await page.getByRole('link', { name: /返回建筑路线/ }).click();
  await expect(page).toHaveURL(new RegExp('#route/route-gz-architecture$'));
});

test('3D 不可用时回退到同一观察任务', async ({ page }) => {
  await page.route('**/architecture/chen-clan-entrance-hall/index.html', route => route.fulfill({
    contentType: 'text/html; charset=utf-8', body: '<p id="loading">无法加载 3D 建筑。</p>',
  }));
  await page.goto(pageUrl(buildingHash));
  await expect(page.getByRole('status').filter({ hasText: '已切换到图文观察' })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByRole('img', { name: '正门厅拆解态' })).toBeVisible();
  await page.getByText('查看观察线索', { exact: true }).press('Enter');
  await expect(page.getByText('屋面与山墙不是同一个构件', { exact: false })).toBeVisible();
});

test('无效建筑回退到地区索引，潮汕不出现广州分类', async ({ page }) => {
  await page.goto(pageUrl('#building/not-found'));
  await expect(page.getByRole('heading', { name: '没有找到这个建筑' })).toBeVisible();
  await page.getByRole('link', { name: /返回地区索引/ }).click();
  await expect(page).toHaveURL(/#regions$/);
  await page.goto(pageUrl('#region/region-cz'));
  await expect(page.locator('.gz-categories a[href="#route/route-yingge-before"]')).toBeVisible();
  await expect(page.getByRole('heading', { name: '广州文化路线' })).toHaveCount(0);
});

const architectureRoute = '#route/route-gz-architecture';
const routeId = 'route-gz-architecture';
const buildingIds = ['arcade-typical', 'chen-clan-entrance-hall'];
const localRecord = (page, store, id) => page.evaluate(([store, id]) =>
  JSON.parse(localStorage.getItem(store) || '{}')[id] ?? null, [store, id]);
const observation = (page, id) => page.evaluate(key => JSON.parse(
  localStorage.getItem('lingnan-architecture-observation:' + key) ?? JSON.stringify(JSON.parse(localStorage.getItem('lingnan-progress') || '{}')[key] ?? null)), routeId + ':' + id);
const routeResult = page => localRecord(page, 'lingnan-route-completed', routeId);
const judge = async (page, option) => {
  await page.getByRole('radio', { name: option, exact: true }).click();
  await page.getByRole('button', { name: '提交观察判断' }).click();
};

for (const id of buildingIds) {
  test('微判断门槛：跳过不能写入观察 · ' + id, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(pageUrl('#building/' + id));
    const submit = page.getByRole('button', { name: '提交观察判断' });
    const skip = page.locator('[data-observed]');
    await expect(submit).toBeVisible();
    // 原生点击已禁用的按钮应无效；旧实现会直接写进度。
    await expect(skip).toBeDisabled();
    await skip.evaluate(button => button.click());
    expect(await observation(page, id), '跳过微判断不得写入观察').toBeNull();
  });

  test('微判断门槛：不作答、连续答错都不写入观察 · ' + id, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(pageUrl('#building/' + id));
    const submit = page.getByRole('button', { name: '提交观察判断' });
    await submit.click();
    await expect(page.locator('[data-gz-quiz-status]')).toContainText('请先选择');
    const wrong = id === 'arcade-typical' ? '仅靠店招与门口台阶' : '屋面和山墙是同一块正面墙体';
    await judge(page, wrong);
    await expect(page.locator('[data-gz-quiz-status]')).toContainText('再想想');
    expect(await observation(page, id), '答错一次不得写入观察').toBeNull();
    await judge(page, wrong);
    await expect(page.locator('[data-gz-quiz-status]')).toContainText('参考结论');
    expect(await observation(page, id), '看到参考答案仍不等于通过').toBeNull();
    await page.reload();
    await expect(submit).toBeVisible();
    expect(await observation(page, id)).toBeNull();
  });
}

test('广州逆序观察：先做陈家祠，再做骑楼，原位引导写小结', async ({ page }) => {
  await page.goto(pageUrl(architectureRoute));
  await page.locator('.gz-stops a[href="' + buildingHash + '"]').click();
  const next = page.locator('.gz-building-next a');
  await expect(page.getByRole('link', { name: /返回建筑路线/ })).toHaveAttribute('href', architectureRoute);
  await expect(next.filter({ hasText: /小结|对照/ })).toHaveCount(0);
  await judge(page, '屋面在上方覆盖，山墙位于屋面两端的侧面');
  await expect(next).toHaveAttribute('href', arcadeBuildingHash);
  await next.click();
  await expect.poll(() => new URL(page.url()).hash).toBe(arcadeBuildingHash);
  await judge(page, '临街柱列、后退铺面与上方楼板');
  await expect(next).toHaveAttribute('href', architectureRoute + '/compare');
  await next.click();
  await expect(page.locator('#gz-compare-text')).toBeFocused();
  expect(await routeResult(page)).toBeNull();
});

test('微判断门槛：窄屏答对两站后仍须提交小结才计路线成果', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const compare = page.locator('#gz-compare-text');
  const submit = page.locator('[data-arch-compare-submit]');
  const status = page.locator('[data-arch-compare-status]');
  const progressLabel = page.locator('[data-route-progress]');
  const note = '骑楼的柱列撑起沿街廊道，正门厅的前檐石柱与门洞组织入口。';
  await page.goto(pageUrl(arcadeBuildingHash));
  await judge(page, '临街柱列、后退铺面与上方楼板');
  await expect(page.getByRole('button', { name: '本站已观察' })).toBeDisabled();
  expect(await observation(page, buildingIds[0])).toMatchObject({ done: true });
  await page.getByRole('link', { name: /返回建筑路线/ }).click();
  await expect(progressLabel).toHaveText('1 / 2 站已观察');
  await compare.fill(note);
  await submit.click();
  await expect(status).toContainText('对比笔记已保存');
  expect(await routeResult(page)).toBeNull();
  await page.locator('.gz-stops a[href="' + buildingHash + '"]').click();
  await judge(page, '屋面在上方覆盖，山墙位于屋面两端的侧面');
  await expect(page.getByRole('button', { name: '本站已观察' })).toBeDisabled();
  expect(await observation(page, buildingIds[1])).toMatchObject({ done: true });
  await page.getByRole('link', { name: /返回建筑路线/ }).click();
  await expect(progressLabel).toHaveText('2 / 2 站已观察');
  await expect(compare).toHaveValue(note);
  expect(await routeResult(page)).toBeNull();
  await submit.click();
  await expect(status).toContainText('已完成「建筑与街巷」路线成果');
  expect(await routeResult(page)).toEqual(expect.any(String));
  await page.goto(pageUrl('#me'));
  await expect(page.getByText('建筑与街巷（3D 观察路线） · 已完成', { exact: true })).toBeVisible();
});

test('微判断门槛：已存旧观察仍计入两站，重做不覆盖旧时间', async ({ page }) => {
  const old = { done: true, at: '2026-12-01T12:00:00.000Z' };
  await page.addInitScript(({ routeId, old, buildingIds }) => {
    if (!localStorage.getItem('lingnan-progress')) {
      localStorage.setItem('lingnan-progress', JSON.stringify({
        [routeId + ':' + buildingIds[0]]: true,
        [routeId + ':' + buildingIds[1]]: old,
      }));
    }
  }, { routeId, old, buildingIds });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(pageUrl(buildingHash));
  await expect(page.getByRole('button', { name: '本站已观察' })).toBeDisabled();
  await judge(page, '屋面在上方覆盖，山墙位于屋面两端的侧面');
  await expect(page.locator('[data-gz-quiz-status]')).toContainText('判断准确');
  expect(await observation(page, buildingIds[1])).toEqual(old);
  await page.goto(pageUrl(architectureRoute));
  await expect(page.locator('[data-route-progress]')).toHaveText('2 / 2 站已观察');
  expect(await routeResult(page)).toBeNull();
  const compare = page.locator('#gz-compare-text');
  const submit = page.locator('[data-arch-compare-submit]');
  await submit.click();
  await expect(page.locator('[data-arch-compare-status]')).toContainText('请先写下');
  expect(await routeResult(page)).toBeNull();
  await compare.fill('骑楼有沿街柱列；门厅有门洞。');
  await submit.click();
  await expect(page.locator('[data-arch-compare-status]')).toContainText('已完成「建筑与街巷」路线成果');
  expect(await routeResult(page)).toEqual(expect.any(String));
  expect(await observation(page, buildingIds[0])).toBe(true);
});

const correctAnswers = ['临街柱列、后退铺面与上方楼板', '屋面在上方覆盖，山墙位于屋面两端的侧面'];

test('跨页观察：即使存储事件延后，两站答对记录都能保存', async ({ page, context }) => {
  await context.addInitScript(() => {
    // 延后应用收到跨页通知，不替换真实 localStorage 或保存逻辑。
    if (location.hash.startsWith('#building/')) window.addEventListener('storage', event => event.stopImmediatePropagation(), true);
  });
  const peer = await context.newPage();
  for (const [index, tab] of [page, peer].entries()) {
    await tab.setViewportSize({ width: 390, height: 844 });
    await tab.goto(pageUrl('#building/' + buildingIds[index]));
    await expect(tab.locator('[data-gz-quiz-submit]')).toBeVisible();
  }
  await Promise.all([judge(page, correctAnswers[0]), judge(peer, correctAnswers[1])]);
  for (const tab of [page, peer]) await expect(tab.locator('[data-observed-status]')).toContainText('已保存');
  await page.goto(pageUrl(architectureRoute));
  await page.reload();
  await expect(page.locator('[data-route-progress]')).toHaveText('2 / 2 站已观察');
});

test('跨页观察：路线实时刷新且保留小结草稿、原输入框和选区', async ({ page, context }) => {
  await page.goto(pageUrl(architectureRoute));
  const peer = await context.newPage();
  await peer.setViewportSize({ width: 390, height: 844 });
  await peer.goto(pageUrl(arcadeBuildingHash));
  await expect(peer.locator('[data-gz-quiz-submit]')).toBeVisible();
  await page.bringToFront();
  const input = page.locator('#gz-compare-text');
  await input.fill('柱列遮雨，门洞组织入口。');
  await input.evaluate(el => { el.dataset.draftProbe = 'original'; el.setSelectionRange(1, 4, 'backward'); });
  await judge(peer, correctAnswers[0]);
  await expect(page.locator('[data-route-progress]')).toHaveText('1 / 2 站已观察');
  await expect(input).toHaveValue('柱列遮雨，门洞组织入口。');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('data-draft-probe', 'original');
  expect(await input.evaluate(el => [el.selectionStart, el.selectionEnd, el.selectionDirection])).toEqual([1, 4, 'backward']);
});

test('清除全部本机学习数据会清除两站新观察与打开的小结草稿', async ({ page, context }) => {
  const peer = await context.newPage();
  await peer.setViewportSize({ width: 390, height: 844 });
  for (const [index, id] of buildingIds.entries()) {
    await peer.goto(pageUrl('#building/' + id));
    await judge(peer, correctAnswers[index]);
  }
  await page.goto(pageUrl(architectureRoute));
  await expect(page.locator('[data-route-progress]')).toHaveText('2 / 2 站已观察');
  const input = page.locator('#gz-compare-text');
  await input.fill('未提交的旧草稿');
  await peer.goto(pageUrl('#me'));
  peer.once('dialog', dialog => dialog.accept());
  await peer.locator('#clear-all').click();
  await expect(page.locator('[data-route-progress]')).toHaveText('0 / 2 站已观察');
  await expect(input).toHaveValue('');
  await page.reload();
  await expect(page.locator('[data-route-progress]')).toHaveText('0 / 2 站已观察');
});

test('录音库清除失败时明确告知，不宣称全部清除', async ({ page }) => {
  await page.goto(pageUrl('#home'));
  await page.evaluate(() => localStorage.setItem('lingnan-progress', JSON.stringify({ 'scene-cz-yingge-role': true })));
  await page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('lingnan-audio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('takes', { autoIncrement: true });
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('takes', 'readwrite');
      tx.objectStore('takes').add({ scene_id: 'scene-cz-yingge-role', phrase_id: 'phrase-cz-yingge-01', phrase_text: '英歌槌', at: new Date().toISOString(), duration_ms: 1000, blob: new Blob(['test'], { type: 'audio/webm' }) });
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
    request.onerror = () => reject(request.error);
  }));
  await page.goto(pageUrl('#me'));
  await expect(page.locator('#takes-list')).toContainText('英歌槌');
  /* 只让第一次 IndexedDB 打开失败：清除录音失败，其余记录仍可清除 */
  await page.evaluate(() => {
    const open = IDBFactory.prototype.open;
    let failed = false;
    IDBFactory.prototype.open = function () {
      if (!failed) { failed = true; throw new Error('Test IndexedDB failure'); }
      return open.apply(this, arguments);
    };
  });
  const dialogs = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });
  /* #me 的封面图与录音列表异步填充会持续改变布局，直接触发按钮以校验清除行为本身 */
  await page.evaluate(() => document.getElementById('clear-all').click());
  await expect.poll(() => dialogs.length, { timeout: 10000 }).toBeGreaterThanOrEqual(2);
  expect(dialogs[1]).toContain('跟读录音未能清除');
  /* 清除后页面会整页刷新并重新落盘空状态，只校验原场景键已被移除 */
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-progress') || '{}')['scene-cz-yingge-role'])).toBeUndefined();
  await page.reload();
  await expect(page.locator('#takes-list')).toContainText('英歌槌');
});
