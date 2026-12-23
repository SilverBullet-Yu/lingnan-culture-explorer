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
  await page.getByRole('link', { name: '岭南图册' }).click();
  await page.locator('.regions-tabs').getByRole('link', { name: /^潮汕/ }).click();
  await page.getByRole('button', { name: '观察脸谱与双槌' }).click();
  const dialog = page.getByRole('dialog', { name: '脸谱与双槌' });
  const hero = dialog.getByRole('img');
  await expect(hero).toHaveAttribute('src', 'yingge/assets/pn-yingge-performance.png');
  await loaded(hero);
  await expect(hero).toHaveAccessibleName('普宁英歌表演者持双槌腾跃');
  await expect(hero).toHaveCSS('object-fit', 'contain');
  await expect(dialog).toContainText('两手各拿着什么');
  const caption = dialog.locator('.guide-observe figcaption');
  await expect(caption).toBeVisible();
  await expect(caption).toHaveText('普宁英歌表演者持双槌腾跃');
  await page.keyboard.press('Escape');
  for (const [id, name] of [['role', 'pn-yingge-costume.jpg'], ['team', 'pn-yingge-team.jpg'], ['legacy', 'yg-train.png']]) {
    await page.goto('/?map=svg#scene/scene-cz-yingge-' + id);
    await loaded(page.locator('img.yg-photo[src="yingge/assets/' + name + '"]'));
    if (id !== 'legacy') {
      await page.getByRole('button', { name: '读资料' }).click();
      await expect(page.locator('#yg-story .yg-caption')).toBeVisible();
      await expect(page.locator('#yg-story')).not.toContainText(/来源：|素材待授权|政府门户网站|摄影学会/);
      await page.locator('[data-study-close]').click();
    }
  }
});

for (const [width, height] of [[1280, 800], [1920, 1080]]) {
  test(`潮汕三站展示读音和跟读，不显示内部审核或制作信息（${width}）`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const [id, text] of [['role', '英歌槌'], ['team', '双龙出海'], ['legacy', '英歌舞']]) {
      await page.goto('/?map=svg#scene/scene-cz-yingge-' + id);
      await page.getByRole('button', { name: '学习手记' }).click();
      await page.locator('[data-study-page="sound"]').click();
      const card = page.locator('#yg-sound .journal-sound');
      await expect(card.getByText(text, { exact: true })).toBeVisible();
      await expect(card.locator('.reading')).toBeVisible();
      await expect(card.locator('.reading')).toContainText('潮汕话读音：');
      await expect(card.locator('.player')).toContainText('逐字跟读 · ' + text);
      await expect(page.locator('#scene-study')).not.toContainText(/复核|审核|音频已提供|单字发音拼接|待补|待提供|暂无旁白|IndexedDB|知识库/);
      const record = card.locator('[data-rec-act="toggle"]');
      await expect(record).toBeVisible();
      await expect(record).toBeEnabled();

      await expect(card.locator('[data-rec-act="compare"]')).toHaveCount(1);
      await expect(page.locator('.player')).toHaveCount(1);
      await expect(page.locator('audio[src="assets/audio/ambient-street.wav"]')).toHaveCount(0);
      const sample = card.locator('audio[data-audio-kind="phrase"]');
      const index = { role: '01', team: '02', legacy: '03' }[id];
      await expect(sample).toHaveAttribute('src', 'assets/audio/phrase-cz-yingge-' + index + '.mp3');
      await card.locator('[data-audio-act="toggle"]').click();
      await expect.poll(() => sample.evaluate(audio => audio.currentTime)).toBeGreaterThan(0);
      await page.locator('[data-study-close]').click();
    }
  });
}
