import { test, expect } from '@playwright/test';

const index = page => page.getByRole('group', { name: '地区索引' });
const pins = page => page.getByRole('group', { name: '地图选站' });
const note = page => page.locator('#regions-journal');

test.use({ reducedMotion: 'reduce' });

test('默认地区深链保留首次使用提示并加载潮汕插图', async ({ page }) => {
  await page.goto('/#regions');
  await expect(page.locator('#lingnan-storage-notice')).toBeVisible();
  await expect(note(page).getByRole('heading')).toHaveText('广州');
  await pins(page).getByRole('button', {name:'潮汕',exact:true}).click();
  await expect(note(page).getByRole('heading')).toHaveText('潮汕');
  await expect.poll(() => note(page).getByRole('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
});

test('地图与地区索引联动，只展开一份手记并进入开放地区', async ({ page }) => {
  await page.goto('/?map=svg#regions');
  await expect(index(page).getByRole('button')).toHaveCount(6);
  await expect(note(page).getByRole('heading')).toHaveText('广州');
  await expect(note(page).getByRole('img')).toBeVisible();
  await expect.poll(() => note(page).getByRole('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  for (const [name,id] of [['广州','gz'],['潮汕','cz']]) {
    await pins(page).getByRole('button', { name, exact: true }).press('Enter');
    await expect(index(page).getByRole('button', { name: new RegExp(name) })).toHaveAttribute('aria-pressed','true');
    await expect(note(page).getByRole('heading')).toHaveText(name);
    await note(page).getByRole('link', { name: new RegExp('进入'+name) }).click();
    const gz=id==='gz';
    await expect(page).toHaveURL(new RegExp('#region/region-'+id+'$'));
    if (gz) await expect(page.getByRole('heading',{name:'建筑与街巷',exact:true})).toBeVisible();
    else await expect(page.locator('#app a[href="#route/route-yingge-before"]')).toBeVisible();
    await page.goBack();
  }
});

test('手机地区索引保留简介和原有导航，无横向滚动', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?map=svg#regions');
  const trigger = page.locator('#lh-menu-btn');
  await trigger.click();
  const menu = page.locator('#lh-menu');
  await expect(menu.getByRole('navigation', {name: '手记目录'}).getByRole('link')).toHaveCount(5);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  for(const name of ['佛山','梅州','香港','澳门']) {
    await index(page).getByRole('button', {name: new RegExp(name)}).click();
    await expect(note(page).getByText('仅可查看简介', {exact:true})).toBeVisible();
    const photo = note(page).getByRole('img');
    await expect(photo).toHaveCount(1);
    await expect.poll(() => photo.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await expect(note(page).locator('figcaption')).toContainText('CC BY-SA 4.0');
    await expect(note(page).getByRole('link', {name: /查看简介/})).toBeVisible();
  }
  await note(page).getByRole('link', {name: /查看简介/}).click();
  await expect(page).toHaveURL(new RegExp('#region/region-mo$'));
  await expect(page.getByRole('heading', {name:'澳门的学习内容暂未开放'})).toBeVisible();
  await page.goBack();
  await page.locator('#lh-back-map').click();
  await expect(page.locator('.immersive-home')).toBeVisible();
});
