import { test, expect } from '@playwright/test';

async function expectDecoded(img) {
  await img.scrollIntoViewIfNeeded();
  await expect(img).toBeVisible();
  const size = await img.evaluate(async el => {
    await el.decode();
    return [el.naturalWidth, el.naturalHeight];
  }, null, { timeout: 10000 });
  expect(size[0]).toBeGreaterThan(0);
  expect(size[1]).toBeGreaterThan(0);
}

test('首页进入恩宁路街景、街区选读和英歌练习图均能加载', async ({ page }) => {
  await page.goto('/?map=svg#home');
  await page.getByRole('button', { name: '广州', exact: true }).press('Enter');
  await expect(page).toHaveURL(/#explore\/guangzhou$/);
  const street = page.getByRole('img', { name: /西关 · 恩宁路/ });
  await expect(street).toHaveAttribute('src', 'assets/guangzhou-explore/street.webp');
  await expectDecoded(street);
  await page.getByRole('button', { name: '建筑与街巷' }).click();
  await page.getByRole('link', { name: '街区选读' }).click();
  await expect(page).toHaveURL(/#route\/route-gz-architecture\/enning-reading$/);
  const reading = page.getByRole('dialog', { name: '街区选读' }).locator('details[open]');
  await expect(reading.locator(':scope > summary')).toHaveText('恩宁路街区 · 选读');
  await expectDecoded(page.locator('[data-trip-sheet=reading] .trip-album').locator('img[src$="gz-arcade.png"]'));
  await page.goto('/?map=svg#scene/scene-cz-yingge-legacy');
  const practice = page.getByRole('img', { name: /多人英歌练习场景/ });
  await expect(practice).toHaveAttribute('src', 'yingge/assets/yg-train.png');
  await expectDecoded(practice);
});

// 文化圈与地区共用左页索引，照片说明与作者署名展示在点开的地区正文里。
for (const [culture, id, subject, caption] of [
  ['guangfu', 'gz', '恩宁路', 'Tombus20032000 摄 · CC BY-SA 4.0'],
  ['chaoshan', 'cz', '下西平路', '三猎 摄 · CC BY-SA 4.0'],
]) {
  test('文化圈索引与地区封面使用同一张已署名街景图 · ' + culture, async ({ page }) => {
    await page.goto('/?map=svg#culture/' + culture);
    await expect(page.locator('#field-sheet .culture-overview')).toBeVisible();
    const hash = '#region/region-' + id;
    const tab = page.locator('.regions-tabs a[href="' + hash + '"]');
    const path = 'assets/regions/region-' + id + '.webp';
    await expect(tab.locator('img')).toHaveAttribute('src', path);
    await expectDecoded(tab.locator('img'));
    await tab.click();
    await expect(page).toHaveURL('/?map=svg' + hash);
    await expect(tab).toHaveAttribute('aria-current', 'page');
    const cover = page.locator('#field-sheet .regions-photo');
    const image = cover.getByRole('img', { name: new RegExp(subject) });
    await expect(image).toHaveAttribute('src', path);
    await expectDecoded(image);
    await expect(cover.locator('figcaption')).toContainText(caption);
    await expect(cover.locator('figcaption')).toBeVisible();
  });
}

test('三大文化圈展示相应的新版教学插画', async ({page}) => {
  for (const [key,art] of [['guangfu','opera'],['kejia','qilin'],['chaoshan','yulan']]) {
    await page.goto('/#culture/'+key);
    const image = page.locator('.culture-photo img');
    await expect(image).toHaveAttribute('src','assets/'+art+'-art.svg');
    await expectDecoded(image);
  }
});
