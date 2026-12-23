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

// 文化圈与地区共用左页索引，正文只展示取景内容。
for (const [culture, id, subject, caption] of [
  ['guangfu', 'gz', '恩宁路', '恩宁路骑楼街景'],
  ['chaoshan', 'cz', '下西平路', '潮州下西平路老街坊'],
]) {
  test('文化圈索引与地区封面使用同一张街景图 · ' + culture, async ({ page }) => {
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
    await expect(cover.locator('figcaption')).toHaveText(caption);
    await expect(cover.locator('figcaption')).toBeVisible();
  });
}

test('三大文化圈展示地区实拍，仅保留地点、民俗资料和收藏入口', async ({page}) => {
  for (const [key,area,subject,author,topic] of [
    ['guangfu','gz','恩宁路','Tombus20032000','粤剧'],
    ['kejia','mz','兴宁围龙屋','HKB08','舞麒麟'],
    ['chaoshan','cz','下西平路','三猎','盂兰胜会'],
  ]) {
    await page.goto('/#culture/'+key);
    const figure = page.locator('.culture-photo');
    const image = figure.getByRole('img', { name: new RegExp(subject) });
    await expect(image).toHaveAttribute('src','assets/regions/region-'+area+'.webp');
    await expectDecoded(image);
    await expect(figure).not.toContainText(author);
    await expect(figure).toContainText(subject);
    await expect(page.locator('body')).not.toContainText(/CC BY|缩放裁切|图片来源|照片出处|素材待授权/);
    await expect(figure.getByRole('link',{name:/文化资料/})).toContainText(topic);
  }
});

test('完整地图港澳入口加载地区实拍并链接到对应地区', async ({page}) => {
  await page.goto('/?map=svg#atlas');
  for (const area of ['hk','mo']) {
    const link = page.locator('.atlas-region-pin[data-region="region-'+area+'"]');
    await expect(link).toHaveAttribute('href','#region/region-'+area);
    const image = link.locator('img.territory-art');
    await expect(image).toHaveAttribute('src','assets/regions/region-'+area+'.webp');
    await expectDecoded(image);
  }
});
