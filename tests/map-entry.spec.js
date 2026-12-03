import { test, expect } from '@playwright/test';

const atlas = page => page.locator('.immersive-home');
const directory = page => page.getByRole('button', { name: '目录', exact: true });

test('裸地址和旧首页链接直接进入完整无侧壁 SVG 地图', async ({ page }) => {
  for (const url of ['/?map=svg', '/?map=svg#home']) {
    await page.goto(url);
    await expect(atlas(page)).toBeVisible();
    await expect(atlas(page).locator('.home-paper-map text[data-city]')).toHaveCount(23);
    await expect(atlas(page).locator('.atlas-side-layer, .atlas-floor-layer')).toHaveCount(0);
    await expect(atlas(page).locator('.home-paper-map text[data-city]').filter({ hasText: /^澳门$/ })).toBeVisible();
    await expect(page.getByRole('img', { name: '广东选站地图' })).toHaveCount(0);
  }
});

test('个人中心抽屉支持键盘关闭、焦点归还和真实导航', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?map=svg');
  const btn = page.locator('#lh-profile-btn');
  const drawer = page.locator('#lh-drawer');
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(drawer).not.toHaveClass(/open/);
  await btn.press('Enter');
  await expect(drawer).toHaveClass(/open/);
  await page.keyboard.press('Escape');
  await expect(drawer).not.toHaveClass(/open/);
  await expect(btn).toBeFocused();
  await btn.click();
  await page.locator('#lh-full-me').click();
  await expect(page).toHaveURL(/#me$/);
});

test('独立完整地图深链仍可直接打开并返回首页', async ({ page }) => {
  await page.goto('/?map=svg#atlas');
  await expect(page.locator('.atlas-region')).toHaveCount(23);
  await expect(page.locator('.atlas-side-layer')).toBeAttached();
  await page.getByRole('link', { name: /返回首页/ }).click();
  await expect(page).toHaveURL(/#home$/);
  await expect(atlas(page)).toBeVisible();
  await expect(page).toHaveTitle('岭南游纪 · 文化地图');
});

test('首页默认纸本地图可缩放；独立地图仍保留 3D',async({page})=>{
  await page.goto('/');
  await expect(page.locator('.home-paper-map')).toBeVisible();
  await page.getByRole('button',{name:'放大地图',exact:true}).click();
  await expect(page.locator('#atlas-zoom')).not.toHaveText('100%');
  await page.goto('/#atlas');
  await expect(page.locator('#atlas3d-slot canvas')).toBeVisible({timeout:20000});
  await expect.poll(()=>page.evaluate(()=>window.__atlas3dInfo?.().surfaceOnly)).toBe(false);
  await page.goBack();
  await expect(page.locator('.home-paper-map')).toBeVisible();
});

test('首页本机数据说明可展开，确认后回到其他页面不重复弹出', async ({ page }) => {
  await page.goto('/?map=svg');
  const info = page.getByRole('button', { name: '学习记录仅存本机' });
  await info.click();
  await expect(page.locator('#home-privacy').getByText(/两者都不上传/)).toBeVisible();
  await page.getByRole('button', { name: '知道了' }).click();
  await expect(info).toHaveAttribute('aria-expanded', 'false');
  await page.goto('/?map=svg#topics');
  await expect(page.locator('#lingnan-storage-notice')).toHaveCount(0);
});


test('强制 SVG 时地点标记可打开广州与潮汕地区页', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for(const [label,title,id] of [['广州 · 建筑','广州文化路线','#region/region-gz'],['普宁 · 英歌','潮汕文化路线','#region/region-cz']]){
    await page.goto('/?map=svg');
    await expect(page.locator('.immersive-home .home-paper-map')).toBeVisible();
    const pin=page.getByRole('button',{name:label,exact:true});
    await expect(pin).toBeVisible();
    await pin.press('Enter');
    const note=page.locator('#home-location-note');
    await expect(note.getByRole('heading')).toHaveText(title);
    await note.getByRole('link',{name:/进入广州|进入潮汕/}).click();
    await expect(page).toHaveURL(new RegExp(id+'$'));
  }
});


test('SVG 初始化失败时仍能在备选列表打开并进入地点手记路线', async ({ page }) => {
  await page.route('**/assets/home-provincial-map.svg',route=>route.abort());
  await page.goto('/?map=svg');
  await expect(atlas(page).locator('.atlas-fallback')).toBeVisible();
  const pin=atlas(page).locator('.atlas-fallback').getByRole('button',{name:'广州 · 建筑',exact:true});
  await expect(pin).toBeVisible();
  await expect(atlas(page).locator('.atlas-fallback').getByRole('button',{name:'普宁 · 英歌',exact:true})).toBeVisible();
  await pin.press('Enter');
  await page.locator('#home-location-note').getByRole('link',{name:/进入广州|进入路线/}).click();
  await expect(page).toHaveURL(/#region\/region-gz$/);
});
