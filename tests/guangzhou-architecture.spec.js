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
  const entry=page.locator('.gz-two-stops a[href="'+buildingHash+'"]');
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
  const entry=page.locator('.gz-two-stops a[href="'+arcadeBuildingHash+'"]');
  const cards=page.locator('.gz-two-stops .gz-tile');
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
  await expect(page.getByRole('link', { name: /进入英歌上场前/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: '广州文化路线' })).toHaveCount(0);
});
