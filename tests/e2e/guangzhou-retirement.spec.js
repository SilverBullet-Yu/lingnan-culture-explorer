import {test,expect} from '@playwright/test';

const url=hash=>'/?map=svg'+hash;
const route='#route/route-gz-architecture';

test('广州只开放建筑路线，恩宁路为不计进度的选读',async({page})=>{
  await page.goto(url('#region/region-gz'));
  await expect(page.locator('#field-sheet').getByRole('heading',{name:'广州',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:/进入西关生活手记/})).toHaveCount(0);
  await expect(page.locator('#field-sheet .regions-entry')).toHaveCount(1);
  await page.getByRole('link',{name:/建筑与街巷/}).click();
  await expect(page.locator('[data-trip-count]')).toHaveText('0 / 2');
  const before=await page.evaluate(()=>localStorage.getItem('lingnan-progress'));
  await page.getByRole('link',{name:'街区选读'}).click();
  const reading=page.locator('details[aria-labelledby="enning-reading-title"]');
  await expect(reading).toBeVisible();
  await expect(reading).toHaveJSProperty('open',true);
  await expect(reading).toContainText('不计入');
  await expect(reading.getByText(/^先沿恩宁路看连成一线的骑楼柱廊/)).toBeVisible();
  await expect(page.locator('[data-route-progress]')).toHaveText('0 / 2 站已观察');
  await expect(reading.getByRole('button')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-trip-count]')).toHaveText('0 / 2');
  expect(await page.evaluate(()=>localStorage.getItem('lingnan-progress'))).toBe(before);
});

test('旧茶楼、街区及西关路线深链兼容，历史记录仍可查看',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('lingnan-notice-dismissed','1');
    localStorage.setItem('lingnan-progress',JSON.stringify({'scene-gz-xiguan':{done:true,at:'2026-11-20'},'scene-gz-street':true}));
    localStorage.setItem('lingnan-task-results',JSON.stringify({'task-gz-2':{answer:0,at:'2026-11-21'},'task-gz-3':{answer:1,at:'2026-11-22'}}));
    localStorage.setItem('lingnan-route-completed',JSON.stringify({'route-gz-city-life':'2026-11-23'}));
    localStorage.setItem('lingnan-notes',JSON.stringify({'scene-gz-xiguan':{text:'原茶楼学习笔记',at:'2026-11-20'}}));
  });
  for(const hash of ['#scene/scene-gz-xiguan','#scene/scene-gz-xiguan/task','#route/route-gz-city-life','#scene/scene-gz-street','#scene/scene-gz-street/task']){
    await page.goto(url(hash));
    const target=route+(hash.includes('scene-gz-street')?'/enning-reading':'');
    await expect(page).toHaveURL(url(target));
    if(hash.includes('scene-gz-street')) await expect(page.getByText(/^先沿恩宁路看连成一线的骑楼柱廊/)).toBeVisible();
  }
  await page.goto(url('#me'));
  await expect(page.getByText('原茶楼学习笔记',{exact:true})).toBeVisible();
  const archive=page.getByRole('region',{name:'已下线学习记录'});
  for(const text of ['西关生活手记','西关茶楼','恩宁路街区','2026-11-21','2026-11-22','2026-11-23']) await expect(archive).toContainText(text);
  await expect(page.locator('.lh-global')).toContainText('站点进度 0/5');
});
