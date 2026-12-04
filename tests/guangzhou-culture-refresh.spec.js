import {test,expect} from '@playwright/test';
const route='#route/route-gz-architecture';
const retired=['#scene/scene-gz-qilou','#scene/scene-gz-qilou/task','#route/route-arcade-market/learning'];
test('广州分类进入建筑路线，两站串联且明确记录观察',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:1163,height:878});
  await page.goto('/?map=svg#regions');
  await page.locator('#regions-journal').getByRole('link',{name:/进入广州/}).click();
  await expect(page.getByRole('heading',{name:'广州文化路线',exact:true})).toBeVisible();
  for(const title of ['建筑与街巷','西关生活手记','广府民俗']) await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
  await expect(page.getByText('筹备中',{exact:true})).toBeVisible();
  await page.getByRole('link',{name:/进入西关生活手记/}).click();
  await expect(page).toHaveURL(new RegExp('#route/route-gz-city-life$'));
  await page.getByRole('link',{name:'开始第一站'}).click();
  await expect(page).toHaveURL(new RegExp('#scene/scene-gz-xiguan$'));
  await page.locator('.crumb2').getByRole('link',{name:/返回路线/}).click();
  await page.locator('.crumb2').getByRole('link',{name:/返回广州地区/}).click();
  await page.getByRole('link',{name:/查看建筑文化路线/}).click();
  await expect(page).toHaveURL(new RegExp(route+'$'));
  await expect(page.locator('[data-architecture-progress]')).toHaveText('0 / 2 站已观察');
  await page.getByRole('link',{name:/进入第 1 站 · 3D/}).click();
  await expect(page.frameLocator('[data-gz-stage] iframe').locator('#slider')).toBeEnabled({timeout:15000});
  await page.getByRole('button',{name:'标记本站已观察'}).click();
  await page.getByRole('link',{name:/下一站.*陈家祠/}).click();
  await expect(page.frameLocator('[data-gz-stage] iframe').locator('#slider')).toBeEnabled({timeout:15000});
  await page.getByRole('button',{name:'标记本站已观察'}).click();
  await page.getByRole('link',{name:/返回建筑路线/}).click();
  await expect(page.locator('[data-architecture-progress]')).toHaveText('2 / 2 站已观察');
  await page.goto('/?map=svg#me');
  await expect(page.getByRole('link',{name:'回看建筑与街巷'})).toHaveAttribute('href',route);
  await expect(page.getByText('已完成图文路线',{exact:true})).toBeVisible();
  await expect(page.getByText('2 / 2 站已观察',{exact:true})).toBeVisible();
  await expect(page.locator('.bookmark').getByText('图文路线 · 续学手记',{exact:true})).toBeVisible();
});

test('三个索引与旧深链都不再进入停用的雨天课，历史笔记无损',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('lingnan-notes',JSON.stringify({'scene-gz-qilou':{text:'保留我的旧场景笔记',at:'2026-11-27'},'route-arcade-market':{text:'保留我的旧路线笔记',at:'2026-11-28'}}));
    localStorage.setItem('lingnan-progress',JSON.stringify({'scene-gz-qilou':true}));
    localStorage.setItem('lingnan-route-completed',JSON.stringify({'route-arcade-market':'2026-11-29'}));
    localStorage.setItem('lingnan-favorites',JSON.stringify(['scene-gz-qilou','route-arcade-market','card:scene-gz-qilou','phrase-yue-09']));
  });
  for(const hash of ['#topics','#topics/architecture','#route','#me','#regions','#region/region-gz']){
    await page.goto('/?map=svg'+hash);
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page.locator('#app')).not.toContainText('柱廊下的雨天');
    await expect(page.locator('#app a[href*="scene-gz-qilou"],#app a[href*="route-arcade-market"],#app a[href*="learning/index.html"],#app [data-observe="region-gz"]')).toHaveCount(0);
  }
  await page.goto('/?map=svg#me');
  for(const t of ['保留我的旧场景笔记','保留我的旧路线笔记'])await expect(page.getByText(t,{exact:true})).toBeVisible();
  await page.locator('[data-note-edit="scene-gz-qilou"]').click();
  await page.getByRole('textbox',{name:'编辑笔记'}).fill('我的旧场景笔记（归档后仍可编辑）');
  await page.locator('[data-note-save="scene-gz-qilou"]').click();
  await expect(page.getByText('我的旧场景笔记（归档后仍可编辑）',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('lingnan-notes'))['scene-gz-qilou'].text)).toBe('我的旧场景笔记（归档后仍可编辑）');
  await expect(page.getByRole('link',{name:'开始建筑观察'})).toHaveAttribute('href',route);
  await page.goto('/?map=svg'+route);
  await expect(page.locator('[data-architecture-progress]')).toHaveText('0 / 2 站已观察');
  for(const hash of retired){await page.goto('/?map=svg'+hash);await expect(page).toHaveURL(new RegExp('map=svg'+route+'$'));}
  await page.goto('/learning/index.html');
  await expect(page).toHaveURL(new RegExp(route+'$'));
  await expect(page.getByRole('heading',{name:'建筑与街巷',exact:true})).toBeVisible({timeout:15000});
});
