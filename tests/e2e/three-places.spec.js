import { test, expect } from '@playwright/test';

test.use({reducedMotion:'reduce'});
const paper = '.gz-explore';
const cs = '#explore/chaoshan';
const route = '#route/route-yingge-before';
const snapshot = page => page.evaluate(()=>Object.entries(localStorage).filter(([key])=>key.startsWith('lingnan-') && key !== 'lingnan-travel'));
for (const [code, city, local, food] of [['445200','chaoshan','民俗文化','粿条'],['441600','heyuan','非遗技艺','酿豆腐']]) {
  for (const [width,height] of [[1920,1200],[1600,900],[1366,768],[2560,1440],[1920,1080]]) {
    test(city+' · 直入双热点、手记、离桌和再访 '+width + '×' + height, async ({page})=>{
      await page.setViewportSize({width,height});
      await page.goto('/?map=svg#home');
      const pin=page.locator('.n-marker[data-code="'+code+'"]');
      await expect(page.locator('.n-marker:visible')).toHaveCount(3);
      const original=await snapshot(page);
      await pin.click();
      const view=page.locator(paper);
      await expect(view.locator('.pin:not([aria-pressed=true])')).toHaveCount(2);
      expect(new URL(page.url()).hash).toBe('#explore/'+city);
      await expect(view.locator('.book')).toBeHidden();
      await view.evaluate(el=>Promise.all([...el.querySelectorAll('img')].map(i=>i.decode())));
      const boxes=()=>view.locator('.pin,.beacon,.photo').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
      const before=await boxes();
      await view.locator('.handle').click();
      await expect(view.locator('.book')).toBeVisible();
      expect(await boxes()).toEqual(before);
      await expect(view.locator('.local .pin')).toHaveText(local);
      await view.locator('.food .pin').click();
      await view.getByRole('button', {name:'收起', exact:true}).click();
      await expect(view.locator('.food .pin')).toHaveAttribute('aria-pressed','true');
      await view.locator('.food a').click();
      const game=page.frameLocator('.food-quiz-frame');
      await expect(game.locator('.start')).toContainText(food);
      await game.locator('.back-map').click();
      await expect(view.locator('.food .pin')).toBeFocused();
      await view.locator('.back').click();
      await expect(pin).toBeFocused();
      await pin.click();
      await expect(view.locator('.action:visible,.book:visible')).toHaveCount(0);
      expect(await snapshot(page)).toEqual(original);
    });
  }
}
test('英歌：直达行程、选站后换站再回原处',async({page})=>{
  await page.goto('/?map=svg'+cs);
  await page.locator('.local .pin').click();
  await expect(page.locator('.trip-bar a')).toHaveAttribute('href',cs);
  await page.locator('.trip-bar a').click();
  await expect(page.locator('.local .pin')).toBeFocused();
  await page.keyboard.press('Enter');
  const second=page.locator('.gz-stops a').nth(1);
  await second.click();
  await page.locator('.yg-stations summary').click();
  await page.locator('.yg-stations a[href*=legacy]').click();
  await page.reload();
  await expect(page.locator('.yg-back')).toHaveAttribute('href',route);
  await page.locator('.yg-back').click();
  await expect(second).toBeFocused();
  await page.locator('#app a[href="'+cs+'"]').first().click();
  await expect(page.locator('.local .pin')).toBeFocused();
});
test('河源：非遗直入工坊、回原地；裸链接回地图',async({page})=>{
  await page.goto('/?map=svg#explore/heyuan');
  await page.locator('.local .pin').click();
  const frame=page.frameLocator('.workshop-frame');
  await frame.locator('#workshop-opening button').click();
  await frame.locator('.back-to-site').click();
  await expect(page.locator('.local .pin')).toBeFocused();
  await page.goto('/?map=svg&direct#workshop');
  await page.frameLocator('.workshop-frame').locator('.back-to-site').click();
  await expect(page).toHaveURL(/#home$/);
});
