import {test,expect} from '@playwright/test';

async function expectDecoded(img) {
  await img.scrollIntoViewIfNeeded();
  await expect(img).toBeVisible();
  const size = await img.evaluate(async el => {
    await el.decode();
    return [el.naturalWidth, el.naturalHeight];
  }, null, { timeout: 10000 });
  expect(size[0]).toBeGreaterThan(0);
  expect(size[1]).toBeGreaterThan(0);
}

test('替换后的恩宁路街景与英歌练习图可以从正式页面加载',async({page})=>{
  await page.goto('/?map=svg#home');
  await page.getByRole('button',{name:'广州 · 建筑',exact:true}).press('Enter');
  const home = page.locator('#home-location-note');
  await expect(home.getByRole('link')).toHaveAttribute('href','#region/region-gz');
  await expect(home.locator('img')).toHaveAttribute('src',/assets\/regions\/region-gz\.webp$/);
  await expectDecoded(home.locator('img'));
  await page.goto('/?map=svg#region/region-gz');
  const cover = page.locator('.gz-region-photo img[src$="assets/regions/region-gz.webp"]');
  await expectDecoded(cover);
  await expect(page.locator('.gz-region-photo')).toContainText('Tombus20032000 摄 · CC BY-SA 4.0');
  await page.goto('/?map=svg#route/route-gz-architecture/enning-reading');
  const reading = page.locator('details[open]').filter({has:page.locator('summary',{hasText:'恩宁路街区 · 选读'})});
  const arcade = reading.locator('img[src$="gz-arcade.png"]');
  await expect(arcade).toHaveAttribute('src',/gz-arcade.png$/);
  await expectDecoded(arcade);
  await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
  const practice = page.locator('img[src$="yg-train.png"]').first();
  await expectDecoded(practice);
  await expect(practice).toHaveAttribute('alt', /多人英歌练习场景|练习/);
});

// 文化圈页需要检查「相关地区」卡；页首的文化照片不是本次替换的封面。
for(const [route,container,file,subject,caption] of [
  ['region/region-cz','.culture-photo','regions/region-cz.webp','下西平路',/三猎 摄 · CC BY-SA 4\.0/],
  ['culture/guangfu','.region-card','regions/region-gz.webp','恩宁路',/Tombus20032000 摄 · CC BY-SA 4\.0/],
  ['culture/chaoshan','.region-card','regions/region-cz.webp','下西平路',/三猎 摄 · CC BY-SA 4\.0/],
]){
  test('入口封面：'+route,async({page})=>{
    await page.goto('/?map=svg#'+route);
    const img=page.locator(container+' img[src="assets/'+file+'"]');
    await expectDecoded(img);
    await expect(img).toHaveAttribute('alt',new RegExp(subject));
    const block=page.locator(container).filter({has:page.locator('img[src="assets/'+file+'"]')});
    await expect(block.getByText(caption)).toBeVisible();
  });
}
