import {test,expect} from '@playwright/test';

const url=hash=>'/?map=svg'+hash;

test('广州只开放建筑路线，恩宁路为不计进度的选读',async({page})=>{
  await page.goto(url('#region/region-gz'));
  await expect(page.locator('#field-sheet').getByRole('heading',{name:'广州',exact:true})).toBeVisible();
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
