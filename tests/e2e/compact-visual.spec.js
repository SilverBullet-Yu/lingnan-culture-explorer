import { test, expect } from '@playwright/test';
import { RECIPES, displayNameOf } from '../../src/food/data/recipes.js';

test.use({ reducedMotion: 'reduce' });

for (const width of [640,844]) {
  test('横屏手记和对照照片保持可读 ' + width, async ({page})=>{
    await page.setViewportSize({width,height:width===640?360:390});
    await page.goto('/#scene/scene-cz-yingge-role');
    await page.locator('[data-study-open=understanding]').click();
    const scroll = page.locator('.yg-scroll');
    const close = await page.locator('[data-study-close]').boundingBox();
    for (const ratio of [0,.5,1]) {
      const top = await scroll.evaluate((el,k)=>{
        el.scrollTop = k * (el.scrollHeight - el.clientHeight);
        return el.getBoundingClientRect().top;
      },ratio);
      expect(top).toBeGreaterThanOrEqual(close.y + close.height);
    }
    await expect(page.locator('[data-understanding-submit]')).toBeInViewport({ratio:1});
    await page.goto('/#route/route-gz-architecture');
    await page.locator('[data-trip-open=compare]').click();
    const sheet = page.locator('[data-trip-sheet=compare]');
    await expect(sheet.locator('[data-trip-close]')).toBeFocused();
    await expect(sheet.locator('.trip-pair img')).toHaveCount(2);
    for(const img of await sheet.locator('.trip-pair img').all()) await expect(img).toBeInViewport({ratio:1});
    await sheet.locator('textarea').fill('骑楼遮雨，门厅引导通行。');
    await expect(sheet.locator('textarea')).toBeInViewport();
  });
}

test('完整地图横屏保留地图主体，竖屏地名互不覆盖', async ({page})=>{
  await page.setViewportSize({width:844,height:390});
  await page.goto('/#atlas');
  const labels=page.locator('#atlas3d-slot .atlas3d-label:visible');
  await expect(labels).toHaveCount(23,{timeout:20000});
  const map=await page.locator('#replica-map').boundingBox();
  expect(map.y).toBeLessThan(110);
  expect(map.y+map.height).toBeLessThanOrEqual(390);
  for(const width of [390,320]){
    await page.setViewportSize({width,height:width===390?844:640});
    await expect.poll(()=>labels.evaluateAll(nodes=>{
      const boxes=nodes.map(n=>n.getBoundingClientRect());
      return boxes.length===23 && boxes.every((a,i)=>a.left>=0 && a.right<=innerWidth &&
        boxes.slice(i+1).every(b=>a.right+2<=b.left || b.right+2<=a.left || a.bottom+2<=b.top || b.bottom+2<=a.top));
    })).toBe(true);
  }
});

test('竖屏单道成品占据展示区，结算操作可见',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.clock.install();
  await page.goto('/food-quiz.html');
  await page.locator('#btn-start').click();
  const name=await page.locator('.dish-name').innerText();
  const dish=RECIPES.find(item=>displayNameOf(item)===name.trim());
  for(const item of dish.ingredients) await page.locator('.bag').getByRole('button',{name:item,exact:true}).click();
  await page.locator('[data-region="'+dish.region+'"]').click();
  await page.locator('.submit-btn').click();
  await page.locator('[data-act=culture-ok]').click();
  await page.clock.fastForward(61000);
  const photo=page.locator('.served-list figure:only-child img');
  await expect(photo).toBeInViewport({ratio:1});
  expect((await photo.boundingBox()).height).toBeGreaterThan((await page.locator('.served-list').boundingBox()).height/2);
  await expect(page.locator('[data-act=gallery]')).toBeInViewport({ratio:1});
});
