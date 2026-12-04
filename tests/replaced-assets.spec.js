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

test('替换后的骑楼与英歌练习图可以从正式页面加载',async({page})=>{
  await page.goto('/?map=svg#home');
  await page.getByRole('button',{name:'广州 · 建筑',exact:true}).press('Enter');
  const home = page.locator('#home-location-note');
  await expect(home.getByRole('link')).toHaveAttribute('href','#region/region-gz');
  await expect(home.locator('img')).toHaveAttribute('src',/chen-clan-entrance-hall\/assembled.png$/);
  await expectDecoded(home.locator('img'));
  await page.goto('/?map=svg#scene/scene-gz-street');
  const arcade = page.locator('.specimen img');
  await expect(arcade).toHaveAttribute('src',/gz-arcade.png$/);
  await expectDecoded(arcade);
  await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
  const practice = page.locator('img[src$="yg-train.png"]').first();
  await expectDecoded(practice);
  await expect(practice).toHaveAttribute('alt', /多人英歌练习场景|练习/);
});

// 文化圈页需要检查「相关地区」卡；页首的文化照片不是本次替换的封面。
for(const [route,container,file,subject] of [
  ['region/region-gz','.gz-tile','gz-teahouse.webp','西关茶楼'],
  ['region/region-cz','.culture-photo','cz-paifang.webp','四柱三间'],
  ['scene/scene-gz-xiguan','.specimen','gz-teahouse.webp','趟栊门'],
  ['culture/guangfu','.region-card','gz-teahouse.webp','趟栊门'],
  ['culture/chaoshan','.region-card','cz-paifang.webp','四柱三间'],
]){
  test('原创封面：'+route,async({page})=>{
    await page.goto('/?map=svg#'+route);
    const img=page.locator(container+' img[src="assets/'+file+'"]');
    await expectDecoded(img);
    await expect(img).toHaveAttribute('alt',new RegExp(subject));
    const block=page.locator(container).filter({has:page.locator('img[src="assets/'+file+'"]')});
    if (route === 'region/region-gz') await expect(block.getByRole('link',{name:/进入西关生活手记/})).toHaveAttribute('href','#route/route-gz-city-life');
    else await expect(block.getByText(/图源：岭南游纪项目原创/)).toBeVisible();
  });
}
