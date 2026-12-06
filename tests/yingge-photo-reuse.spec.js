import {test,expect} from '@playwright/test';

test('普宁英歌四张复用照片在主站首页与图文场景中实际加载', async ({page})=>{
  const loaded=async image=>{
    await image.scrollIntoViewIfNeeded();
    await expect.poll(()=>image.evaluate(x=>x.naturalWidth)).toBeGreaterThan(0);
  };
  await page.goto('/?map=svg');
  await page.getByRole('button',{name:'普宁 · 英歌',exact:true}).press('Enter');
  const note=page.locator('#home-location-note');
  const hero=note.locator('img[src="yingge/assets/pn-yingge-performance.png"]');
  await loaded(hero);
  await expect(hero).toHaveCSS('object-fit','contain');
  await expect(note).toContainText('短槌分别举到哪里');
  await expect(note).toContainText('素材待授权');
  for(const [id,name] of [['role','pn-yingge-costume.jpg'],['team','pn-yingge-team.jpg'],['legacy','yg-train.png']]){
    await page.goto('/?map=svg#scene/scene-cz-yingge-'+id);
    await loaded(page.locator('img[src="yingge/assets/'+name+'"]').first());
  }
});
