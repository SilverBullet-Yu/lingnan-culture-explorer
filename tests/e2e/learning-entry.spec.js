import {test,expect} from '@playwright/test';
const route='#route/route-gz-architecture';
test('首页经广州地点手记进入建筑路线，旧地址仍兼容',async({page})=>{
  await page.goto('/?map=svg#home');
  await expect(page.getByRole('link',{name:'进入建筑文化路线',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'广州 · 建筑',exact:true}).press('Enter');
  const entry=page.locator('.n-note-meta a');
  await expect(entry).toHaveAttribute('href','#region/region-gz');
  await entry.press('Enter');
  await page.getByRole('link',{name:/查看建筑文化路线/}).press('Enter');
  await expect(page).toHaveURL(new RegExp(route+'$'));
  await expect(page.getByRole('heading',{name:'建筑与街巷',exact:true})).toBeVisible();
  await page.goto('/learning/index.html');
  await expect(page).toHaveURL(new RegExp(route+'$'));
  await expect(page.locator('#stage1,#stage2,#complete')).toHaveCount(0);
});
