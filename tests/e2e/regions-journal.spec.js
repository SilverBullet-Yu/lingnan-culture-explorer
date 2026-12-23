import { test, expect } from '@playwright/test';

const index = page => page.locator('.regions-tabs');
const note = page => page.locator('#field-sheet');
const map = page => page.getByRole('link', { name: /展开完整地图/ });

test.use({ reducedMotion: 'reduce' });

test('默认地区深链保留首次使用提示并加载潮汕插图', async ({ page }) => {
  await page.goto('/#regions');
  await expect(page.locator('#lingnan-storage-notice')).toBeVisible();
  await expect(note(page).getByRole('heading')).toHaveText('广州');
  await index(page).getByRole('link', { name: /^潮汕/ }).click();
  await expect(note(page).getByRole('heading')).toHaveText('潮汕');
  await expect.poll(() => note(page).getByRole('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
});

test('完整地图与地区索引联动，只展开一份手记并进入开放地区', async ({ page }) => {
  await page.goto('/?map=svg#regions');
  await expect(index(page).getByRole('link')).toHaveCount(6);
  await expect(note(page).getByRole('heading')).toHaveText('广州');
  await expect(note(page).getByRole('img')).toBeVisible();
  await expect.poll(() => note(page).getByRole('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  for (const [name, id, title, route] of [
    ['广州', 'gz', '建筑与街巷', 'route-gz-architecture'],
    ['潮汕', 'cz', '英歌上场前', 'route-yingge-before'],
  ]) {
    await map(page).press('Enter');
    const legend = page.getByRole('dialog').getByRole('complementary', { name: '地区学习与文化介绍' });
    await legend.getByRole('link', { name: new RegExp(name + '.*进入学习') }).press('Enter');
    await expect(page).toHaveURL(new RegExp('#region/region-' + id + '$'));
    await expect(index(page).locator('[aria-current="page"]')).toContainText(name);
    await expect(note(page)).toHaveCount(1);
    await expect(note(page).getByRole('heading')).toHaveText(name);
    await note(page).getByRole('link', { name: new RegExp(title) }).click();
    await expect(page).toHaveURL(new RegExp('#route/' + route + '$'));
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await page.goBack();
    await expect(note(page).getByRole('heading')).toHaveText(name);
  }
});

test('笔记本图录保留地区简介、分类导航和地图返回，无横向滚动', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/?map=svg#regions');
  const tabs = page.getByRole('navigation', { name: '图录分类' });
  await expect(tabs.getByRole('link')).toHaveText(['地区', '主题', '路线']);
  await expect(tabs.getByRole('link', { name: '地区' })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#lh-profile-btn')).toHaveAttribute('href', '#me');
  await map(page).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(map(page)).toBeFocused();
  for (const [name, id, description] of [
    ['佛山', 'fs', '佛山的饮食和街市生活'], ['梅州', 'mz', '围龙屋'],
    ['香港', 'hk', '大坑舞火龙'], ['澳门', 'mo', '历史街区'],
  ]) {
    await index(page).getByRole('link', { name: new RegExp('^' + name) }).click();
    await expect(page).toHaveURL(new RegExp('#region/region-' + id + '$'));
    await expect(note(page).getByRole('heading')).toHaveText(name);
    await expect(note(page).locator('.guide-copy')).toContainText(description);
    const photo = note(page).getByRole('img');
    await expect(photo).toHaveCount(1);
    await expect.poll(() => photo.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await expect(note(page).locator('figcaption')).toHaveText(await photo.getAttribute('alt'));
    await expect(note(page)).not.toContainText(/摄 ·|CC BY|缩放裁切|照片出处/);
    await expect(note(page).locator('a[href^="#"], button')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1366);
  }
  await page.goBack();
  await expect(note(page).getByRole('heading')).toHaveText('香港');
  await page.getByRole('link', { name: '返回文化地图' }).click();
  await expect(page.locator('.immersive-home')).toBeVisible();
});
