import { test, expect } from '@playwright/test';

test('潮汕文字入口：读图、展开线索、返回原地区', async ({ page }) => {
  await page.goto('/?map=svg#regions');
  const tab = page.locator('.regions-tabs').getByRole('link', { name: /^潮汕/ });
  await tab.press('Enter');
  const entry = page.getByRole('button', { name: '观察脸谱与双槌', exact: true });
  await expect(entry).toBeVisible();
  await expect(entry.locator('img, svg')).toHaveCount(0);
  await entry.press('Enter');
  const dialog = page.getByRole('dialog', { name: '脸谱与双槌' });
  await expect(dialog).toBeVisible();
  const photo = dialog.getByRole('img');
  await expect(photo).toHaveAttribute('src', 'yingge/assets/pn-yingge-performance.png');
  await expect.poll(() => photo.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  const answer = dialog.getByText('无法判断整队的节奏');
  await expect(answer).toBeHidden();
  await dialog.getByText('核对观察线索', { exact: true }).press('Enter');
  await expect(answer).toBeVisible();
  await dialog.getByRole('button', { name: '返回图录' }).click();
  await expect(entry).toBeFocused();
  await expect(tab).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#field-sheet h2')).toHaveText('潮汕');
  await entry.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(answer).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(entry).toBeFocused();
  await expect(page).toHaveURL(/#region\/region-cz$/);
});

test('六地索引保留，另四地只有简介、没有观察入口', async ({ page }) => {
  await page.goto('/?map=svg#regions');
  const index = page.locator('.regions-tabs');
  await expect(index.getByRole('link')).toHaveCount(6);
  const sheet = page.locator('#field-sheet');
  for (const name of ['佛山', '梅州', '香港', '澳门']) {
    await index.getByRole('link', { name: new RegExp('^' + name) }).click();
    await expect(sheet.getByRole('heading')).toHaveText(name);
    await expect(sheet.locator('.guide-copy')).toBeVisible();
    await expect(sheet.locator('button, a[href^="#"]')).toHaveCount(0);
  }
});

test('广州没有旧骑楼读图弹窗，入口直达建筑行程', async ({ page }) => {
  await page.goto('/?map=svg#regions');
  const card = page.locator('#field-sheet');
  await expect(card.getByRole('heading')).toHaveText('广州');
  await expect(card.getByRole('button')).toHaveCount(0);
  await card.getByRole('link', { name: /建筑与街巷/ }).click();
  await expect(page).toHaveURL(/#route\/route-gz-architecture$/);
  await expect(page.getByRole('heading', { name: '建筑与街巷', exact: true })).toBeVisible();
});
