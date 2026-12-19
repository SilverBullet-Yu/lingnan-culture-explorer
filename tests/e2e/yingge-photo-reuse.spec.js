import { test, expect } from '@playwright/test';

test('普宁英歌地点手记、地区观察与三站图文实际加载配图', async ({ page }) => {
  const loaded = async image => {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate(x => x.naturalWidth)).toBeGreaterThan(0);
  };
  await page.goto('/?map=svg');
  await page.getByRole('button', { name: '普宁 · 英歌', exact: true }).press('Enter');
  await page.getByRole('button', { name: '地点手记' }).click();
  const note = page.locator('#gz-book');
  await expect(note).toContainText('双槌举到的位置一样吗');
  await loaded(note.getByRole('img', { name: '鼓面与双槌' }));
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: '返回地图' }).click();
  await page.getByRole('link', { name: '岭南图录' }).click();
  await page.locator('.regions-tabs').getByRole('link', { name: /^潮汕/ }).click();
  await page.getByRole('button', { name: '观察脸谱与双槌' }).click();
  const dialog = page.getByRole('dialog', { name: '脸谱与双槌' });
  const hero = dialog.getByRole('img');
  await expect(hero).toHaveAttribute('src', 'yingge/assets/pn-yingge-performance.png');
  await loaded(hero);
  await expect(hero).toHaveCSS('object-fit', 'contain');
  await expect(dialog).toContainText('两手各拿着什么');
  await expect(dialog.locator('figcaption')).toContainText('素材待授权');
  await page.keyboard.press('Escape');
  for (const [id, name] of [['role', 'pn-yingge-costume.jpg'], ['team', 'pn-yingge-team.jpg'], ['legacy', 'yg-train.png']]) {
    await page.goto('/?map=svg#scene/scene-cz-yingge-' + id);
    await loaded(page.locator('img.yg-photo[src="yingge/assets/' + name + '"]'));
  }
});
