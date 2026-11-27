import {test,expect} from '@playwright/test';
test('替换后的骑楼与英歌练习图可以从正式页面加载',async({page})=>{
  await page.goto('/?map=svg#home');
  await page.getByRole('button',{name:'广州 · 骑楼',exact:true}).press('Enter');
  await expect.poll(()=>page.locator('#home-location-note img').evaluate(x=>x.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('#home-location-note img')).toHaveAttribute('src',/gz-arcade.png$/);
  await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
  await expect.poll(()=>page.locator('img[src$="yg-train.png"]').first().evaluate(x=>x.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('img[src$="yg-train.png"]').first()).toHaveAttribute('alt', /多人英歌练习场景|练习/);
});

// 文化圈页需要检查「相关地区」卡；页首的文化照片不是本次替换的封面。
for(const [route,container,file,subject] of [
  ['region/region-gz','.culture-photo','gz-teahouse.webp','趟栊门'],
  ['region/region-cz','.culture-photo','cz-paifang.webp','四柱三间'],
  ['scene/scene-gz-xiguan','.specimen','gz-teahouse.webp','趟栊门'],
  ['culture/guangfu','.region-card','gz-teahouse.webp','趟栊门'],
  ['culture/chaoshan','.region-card','cz-paifang.webp','四柱三间'],
]){
  test('原创封面：'+route,async({page})=>{
    await page.goto('/?map=svg#'+route);
    const img=page.locator(container+' img[src="assets/'+file+'"]');
    await img.scrollIntoViewIfNeeded();
    await expect(img).toBeVisible();
    const decoded=await img.evaluate(async el=>{
      try{await el.decode()}catch{return false}
      return el.naturalWidth>0&&el.naturalHeight>0;
    });
    expect(decoded,'实际图片应成功解码').toBe(true);
    await expect(img).toHaveAttribute('alt',new RegExp(subject));
    const block=page.locator(container).filter({has:page.locator('img[src="assets/'+file+'"]')});
    await expect(block.getByText(/图源：岭南游纪项目原创/)).toBeVisible();
  });
}
