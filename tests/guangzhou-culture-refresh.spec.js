import {test,expect} from '@playwright/test';
const route='#route/route-gz-architecture';
const retired=['#scene/scene-gz-qilou','#scene/scene-gz-qilou/task','#route/route-arcade-market/learning'];
test('广州分类进入建筑路线，两站串联且明确记录观察',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:1163,height:878});
  await page.goto('/?map=svg#regions');
  await page.locator('#regions-journal').getByRole('link',{name:/进入广州/}).click();
  await expect(page.getByRole('heading',{name:'广州文化路线',exact:true})).toBeVisible();
  const categories=page.locator('.gz-categories');
  await expect(categories.getByRole('heading',{name:'建筑与街巷',exact:true})).toBeVisible();
  await expect(categories.getByRole('link')).toHaveCount(1);
  const folk=categories.locator('article').filter({has:page.getByRole('heading',{name:'广府民俗',exact:true})});
  await expect(folk.getByText('筹备中',{exact:true})).toBeVisible();
  await expect(folk.getByRole('link')).toHaveCount(0);
  await expect(folk.getByRole('button')).toHaveCount(0);
  await categories.getByRole('link',{name:/查看建筑文化路线/}).click();
  await expect(page).toHaveURL(new RegExp(route+'$'));
  await expect(page.locator('.gz-two-stops .gz-tile')).toHaveCount(2);
  await expect(page.getByRole('heading',{name:'对照两处观察 · 路线小结'})).toBeVisible();
  const summary=page.locator('summary').filter({hasText:'恩宁路街区 · 选读'});
  const reading=page.locator('details').filter({has:summary});
  await expect(summary).toBeVisible();
  await expect(reading).toHaveJSProperty('open',false);
  await summary.click();
  await expect(reading).toHaveJSProperty('open',true);
  await expect(reading.getByText(/不计入路线任务或学习进度/)).toBeVisible();
  await expect(reading.getByRole('button')).toHaveCount(0);
  await expect(reading.getByText(/^先沿恩宁路.*旧瓶装新酒/)).toBeVisible();
  await expect(page.locator('[data-architecture-progress]')).toHaveText('0 / 2 站已观察');
  await page.getByRole('link',{name:/进入第 1 站 · 3D/}).click();
  await expect(page.frameLocator('[data-gz-stage] iframe').locator('#slider')).toBeEnabled({timeout:15000});
  await page.getByRole('radio',{name:'临街柱列、后退铺面与上方楼板',exact:true}).click();
  await page.getByRole('button',{name:'提交观察判断'}).click();
  await page.getByRole('link',{name:/下一站.*陈家祠/}).click();
  await expect(page.frameLocator('[data-gz-stage] iframe').locator('#slider')).toBeEnabled({timeout:15000});
  await page.getByRole('radio',{name:'屋面在上方覆盖，山墙位于屋面两端的侧面',exact:true}).click();
  await page.getByRole('button',{name:'提交观察判断'}).click();
  await page.getByRole('link',{name:/返回建筑路线/}).click();
  await expect(page.locator('[data-architecture-progress]')).toHaveText('2 / 2 站已观察');
  await page.goto('/?map=svg#me');
  await expect(page.getByRole('link',{name:'写路线小结',exact:true})).toHaveAttribute('href',route+'/compare');
  await expect(page.getByText('已完成图文路线',{exact:true})).toBeVisible();
  await expect(page.getByText('2 / 2 站已观察',{exact:true})).toBeVisible();
  await expect(page.locator('.bookmark').getByText('图文路线 · 续学手记',{exact:true})).toBeVisible();
});

test('索引不展示旧广州入口，深链按新址兼容，历史笔记无损',async({page})=>{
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
    await expect(page.locator('#app a[href*="scene-gz-xiguan"],#app a[href*="scene-gz-street"],#app a[href*="route-gz-city-life"]')).toHaveCount(0);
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
  await page.goto('/?map=svg#route/route-arcade-market');
  await expect(page).toHaveURL(/#region\/region-gz$/);
  for(const hash of retired){await page.goto('/?map=svg'+hash);await expect(page).toHaveURL(new RegExp('map=svg'+route+'$'));}
  for(const hash of ['#scene/scene-gz-xiguan','#scene/scene-gz-xiguan/task','#route/route-gz-city-life']){
    await page.goto('/?map=svg'+hash);
    await expect(page).toHaveURL(new RegExp('map=svg'+route+'$'));
  }
  for(const hash of ['#scene/scene-gz-street','#scene/scene-gz-street/task']){
    await page.goto('/?map=svg'+hash);
    await expect(page).toHaveURL(new RegExp('map=svg'+route+'/enning-reading$'));
    const reading=page.locator('details[open]').filter({has:page.locator('summary',{hasText:'恩宁路街区 · 选读'})});
    await expect(reading.getByText(/^先沿恩宁路.*旧瓶装新酒/)).toBeVisible();
  }
  await page.goto('/learning/index.html');
  await expect(page).toHaveURL(new RegExp(route+'$'));
  await expect(page.getByRole('heading',{name:'建筑与街巷',exact:true})).toBeVisible({timeout:15000});
});
