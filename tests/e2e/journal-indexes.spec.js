import {test,expect} from '@playwright/test';
const section=(page,key)=>page.locator('.regions-spread.field-section[data-h5-page='+key+']');

test('三条观察选题指向正式场景或建筑选读，筹备主题仍有空态',async({page})=>{
  await page.goto('/?map=svg#topics');
  const index=section(page,'topics'), rows=index.locator('button.field-row[aria-pressed]');
  await expect(rows).toHaveCount(3);
  for(const [i,name,id] of [[0,'建筑与空间','#route/route-gz-architecture'],[1,'声音与协作','#scene/scene-cz-yingge-team'],[2,'街区与记忆','#route/route-gz-architecture/enning-reading']]){
    await expect(rows.nth(i)).toContainText(name);await rows.nth(i).press('Enter');
    await expect(rows.nth(i)).toHaveAttribute('aria-pressed','true');
    await expect(index.locator('button.field-row[aria-pressed=true]')).toHaveCount(1);
    await expect(index.locator('.regions-folio a.regions-entry')).toHaveAttribute('href',id);
  }
  const catalog=index.locator('details.field-catalog');await catalog.locator('summary').click();
  for(const key of ['architecture','folk','food','nature','dialect','craft','history']) await expect(catalog.locator('a[href="#topics/'+key+'"]')).toBeVisible();
  await expect(catalog.locator('a[href^="#scene/"]')).toHaveCount(3);
  for(const id of ['cz-yingge-role','cz-yingge-team','cz-yingge-legacy']) await expect(catalog.locator('a[href="#scene/scene-'+id+'"]')).toBeVisible();
  await expect(catalog.locator('a[href="#route/route-gz-architecture"]')).toBeVisible();
  await catalog.locator('a[href="#topics/nature"]').click();await expect(page.getByRole('heading',{name:'该主题暂无路线'})).toBeVisible();
  await page.goto('/?map=svg#topics');
  await rows.filter({hasText:'街区与记忆'}).click();
  await index.locator('.regions-folio a.regions-entry').click();
  await expect(page).toHaveURL(/#route\/route-gz-architecture\/enning-reading$/);
  await expect(page.locator('details[open]').filter({has:page.locator('summary',{hasText:'恩宁路街区 · 选读'})})).toBeVisible();
});
test('续学手记显示本人实际所在站及下一步',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('lingnan-scene-steps',JSON.stringify({'scene-cz-yingge-team':{read:true}})));
  await page.goto('/?map=svg#me');const resume=section(page,'me').locator('.bookmark');
  await expect(resume).toContainText('声音与协作');await expect(resume).toContainText('理解动作');
  await expect(resume.locator('.cta')).toHaveAttribute('href','#scene/scene-cz-yingge-team');await expect(page.locator('#clear-all')).toBeVisible();
});
test('空记录不虚构已学场景',async({page})=>{
  await page.goto('/?map=svg#me');const left=section(page,'me').locator('.regions-left');
  await expect(left.getByRole('heading',{name:'今天，从哪里开始？'})).toBeVisible();
  await expect(left.getByRole('link',{name:'开始建筑观察'})).toHaveAttribute('href','#route/route-gz-architecture');
  const management=section(page,'me').locator('details.field-record-management');
  await expect(management.locator('#takes-list')).toBeHidden();
  await management.locator('summary').click();
  await expect(management.getByRole('heading',{name:'0 / 3 个场景',exact:true})).toBeVisible();
  await expect(page.locator('.lh-global')).toContainText('站点进度 0/5');
  await expect(page.locator('.bookmark .cta')).toHaveAttribute('href','#route');
  await expect(page.locator('[data-learning]')).toHaveCount(0);await expect(page.locator('#takes-list')).toBeVisible();
});
