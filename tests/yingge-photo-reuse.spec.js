import {test,expect} from '@playwright/test';

test('普宁英歌复用照片在主应用与子应用中实际加载', async ({page})=>{
  const loaded=async image=>{
    await image.scrollIntoViewIfNeeded();
    await expect.poll(()=>image.evaluate(x=>x.naturalWidth)).toBeGreaterThan(0);
  };
  await page.goto('/?map=svg');
  await page.getByRole('button',{name:'普宁 · 英歌',exact:true}).press('Enter');
  await loaded(page.locator('#home-location-note img'));
  await expect(page.locator('#home-location-note img')).toHaveCSS('object-fit','contain');
  await expect(page.locator('#home-location-note')).toContainText('短槌分别举在什么位置');
  for(const [id,name] of [['role','costume'],['team','team']]){
    await page.goto('/?map=svg#scene/scene-cz-yingge-'+id);
    await loaded(page.locator('img[src$="pn-yingge-'+name+'.jpg"]').first());
  }
  await page.goto('/yingge/index.html#detail');
  await loaded(page.locator('.detail-hero-figure img[src$="pn-yingge-performance.png"]'));
  await expect(page.locator('.detail-hero-figure figcaption')).toContainText('素材待授权');
  await page.goto('/yingge/index.html#story/ch4/interact');
  await loaded(page.locator('#pr-card-start img[src$="pn-yingge-costume.jpg"]'));
  await loaded(page.locator('#pr-card-perform img[src$="pn-yingge-team.jpg"]'));
});
