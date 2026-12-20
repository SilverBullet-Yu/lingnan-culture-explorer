import { test, expect } from '@playwright/test';

const atlas = page => page.locator('.immersive-home');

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

test('我的探索支持键盘直达，返回地图后可再次点击进入', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?map=svg');
  const profile = page.locator('#lh-profile-btn');
  // 顶栏先于种子数据挂载，等入口实际开放后再用键盘激活。
  await expect(profile).toBeVisible();
  await expect(profile).toHaveAttribute('href', '#me');
  await profile.focus();
  await expect(profile).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#me$/);
  await expect(page.getByRole('heading', { name: '我的探索' })).toBeVisible();
  await expect(profile).toBeHidden();
  await page.locator('#lh-back-map').press('Enter');
  await expect(atlas(page)).toBeVisible();
  await profile.click();
  await expect(page).toHaveURL(/#me$/);
});

test('独立完整地图深链仍可直接打开并返回首页', async ({ page }) => {
  await page.goto('/?map=svg#atlas');
  await expect(page.locator('.atlas-region')).toHaveCount(23);
  await expect(page.locator('.atlas-side-layer')).toBeAttached();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: /收起地图/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#regions$/);
  await expect(dialog).toHaveCount(0);
  await page.getByRole('link', { name: /展开完整地图/ }).click();
  await dialog.getByRole('button', { name: /收起地图/ }).click();
  await expect(page).toHaveURL(/#regions$/);
  await page.locator('#lh-back-map').click();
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
  await expect(page.locator('#home-privacy').getByText(/都不会上传/)).toBeVisible();
  await page.getByRole('button', { name: '知道了' }).click();
  await expect(info).toHaveAttribute('aria-expanded', 'false');
  await page.goto('/?map=svg#topics');
  await expect(page.locator('#lingnan-storage-notice')).toHaveCount(0);
});


const stations = [
  ['440100', '广州', 'guangzhou', '建筑与街巷'],
  ['445200', '普宁 · 英歌', 'chaoshan', '民俗文化'],
  ['441600', '河源', 'heyuan', '非遗技艺'],
];

async function visitStationAndReturn(page, map, [code, label, slug, entry]) {
  const pin = map.getByRole('button', { name: label, exact: true });
  await expect(pin).toBeVisible();
  await expect(pin).toHaveAttribute('data-code', code);
  await expect(pin).toHaveAttribute('aria-label', label);
  await expect(pin).not.toHaveAttribute('aria-pressed');
  await pin.press('Enter');
  await expect(page).toHaveURL(new RegExp('#explore/' + slug + '$'));
  await expect(page.getByRole('button', { name: entry })).toBeVisible();
  await expect(page.locator('#home-location-note')).toHaveCount(0);
  const back = page.getByRole('link', { name: '返回地图', exact: true });
  await expect(back).toBeFocused();
  await expect(back).toHaveAttribute('href', '#home');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#home$/);
  await expect(pin).toBeFocused();
  await expect(pin).toHaveAttribute('aria-current', 'location');
  await expect(pin).not.toHaveAttribute('aria-pressed');
  await expect(map.locator('.n-marker[aria-current="location"]')).toHaveCount(1);
  await expect(atlas(page).locator('#home-location-note')).toHaveCount(0);
}

test('强制 SVG 时三枚纸签各自进入对应的实景探索页', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const station of stations) {
    await page.goto('/?map=svg');
    await expect(atlas(page).locator('.home-paper-map')).toBeVisible();
    await visitStationAndReturn(page, atlas(page), station);
  }
});

test('SVG 初始化失败时可用键盘从备选列表往返三地，并进入广州建筑路线', async ({ page }) => {
  await page.route('**/assets/home-provincial-map.svg', route => route.abort());
  await page.goto('/?map=svg');
  const fallback = atlas(page).locator('.atlas-fallback');
  await expect(fallback).toBeVisible();
  await expect(fallback.locator('.n-marker')).toHaveCount(3);
  for (const [, name] of stations) {
    await expect(fallback.getByRole('button', { name, exact: true })).toBeVisible();
  }
  for (const station of stations) await visitStationAndReturn(page, fallback, station);
  await fallback.getByRole('button', { name: '广州', exact: true }).press('Enter');
  await expect(page).toHaveURL(/#explore\/guangzhou$/);
  await page.getByRole('button', { name: '建筑与街巷' }).press('Enter');
  await expect(page).toHaveURL(/#route\/route-gz-architecture$/);
  await expect(page.locator('.gz-stops a')).toHaveCount(2);
});
