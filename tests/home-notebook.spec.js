import { expect, test } from '@playwright/test';

const routes = [
  ['广州 · 建筑', '广州文化路线', '#region/region-gz', '广州文化路线'],
  ['普宁 · 英歌', '潮汕文化路线', '#region/region-cz', '潮汕'],
];

for (const [width, height] of [[1440,900],[1366,768],[390,844]]) {
  test('地点手记可点选，广州与普宁统一先进入地区页 '+width, async ({ browser, baseURL }) => {
    test.setTimeout(65000);
    const mobile=width===390;
    const page=await browser.newPage({baseURL,viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
    const faults=[];page.on('pageerror', e=>faults.push(e.message));
    try {
      await page.goto('/');
      await expect(page.locator('.home-paper-map')).toBeVisible({timeout:30000});
      const note=page.locator('#home-location-note');
      await expect(note).toBeHidden();
      for(const [label,title,id,h1Text] of routes){
        const marker=page.getByRole('button',{name:label,exact:true});
        await expect(marker).toBeVisible();
        if(mobile)await marker.tap();
        else await marker.press('Enter');
        await expect(note.getByRole('heading')).toHaveText(title);
        await expect(marker).toHaveAttribute('aria-pressed','true');
        await expect(page.locator('.n-marker[aria-pressed=true]')).toHaveCount(1);
        const link=note.getByRole('link',{name:/进入广州|进入潮汕/});
        if(!mobile)await expect(link).toBeFocused();
        const box=await note.boundingBox();
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x+box.width).toBeLessThanOrEqual(width);
        expect(box.y+box.height).toBeLessThanOrEqual(height);
        await link.click();
        await expect(page).toHaveURL(new RegExp(id+'$'));
        await expect(page.locator('main h1')).toContainText(h1Text);
        await page.goBack();
        await expect(page.locator('.immersive-home')).toBeVisible();
        await expect(note).toBeHidden();
      }
      expect(faults).toEqual([]);
    } finally {await page.close();}
  });

  test('普宁地点手记经潮汕地区页往返三站英歌图文路线 '+width, async ({ browser, baseURL }) => {
    test.setTimeout(60000);
    const mobile=width===390;
    const page=await browser.newPage({baseURL,viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
    try {
      await page.goto('/');
      const note=page.locator('#home-location-note');
      const marker=page.getByRole('button',{name:'普宁 · 英歌',exact:true});
      const open=async pin=>{await expect(pin).toBeVisible();if(mobile)await pin.tap();else await pin.press('Enter');};
      await open(marker);
      const entry=note.getByRole('link',{name:/进入潮汕/});
      await expect(entry).toHaveAttribute('href','#region/region-cz');
      if(mobile)await entry.tap();else await entry.press('Enter');
      await expect(page).toHaveURL(/#region\/region-cz$/);
      await expect(page.locator('#app a[href^="#yingge"]')).toHaveCount(0);
      await page.locator('#app a[href="#route/route-yingge-before"]').click();
      await expect(page).toHaveURL(/#route\/route-yingge-before$/);
      await page.getByRole('link',{name:'开始第一站',exact:true}).click();
      await expect(page).toHaveURL(/#scene\/scene-cz-yingge-role$/);
      await page.locator('.crumb, .crumb2').getByRole('link',{name:/返回.*路线/}).click();
      await page.locator('.crumb, .crumb2').getByRole('link',{name:/返回潮汕/}).click();
      await expect(page).toHaveURL(/#region\/region-cz$/);
      await page.getByRole('link',{name:'← 返回文化地图',exact:true}).click();
      await expect(page).toHaveURL(/#home$/);
      await expect(note).toBeHidden();
    } finally {await page.close();}
  });
}

test('桌面地图标记只在主动点击时打开手记', async ({ page }) => {
  await page.goto('/#home');
  const note = page.locator('#home-location-note');
  for (const name of ['普宁 · 英歌', '广州 · 建筑']) {
    const pin = page.getByRole('button', { name, exact: true });
    await pin.hover();
    await expect(pin).toHaveAttribute('aria-pressed', 'false', { timeout: 1200 });
    await expect(note).toBeHidden();
    await pin.click();
    await expect(note).toBeVisible();
    await page.getByRole('button', { name: '关闭地点手记' }).click();
    await expect(note).toBeHidden();
    await expect(pin).toBeFocused();
  }
});
