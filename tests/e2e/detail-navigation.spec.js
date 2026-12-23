import { test, expect } from '@playwright/test';

const sections = [
  ['topics', '主题', {
    architecture: '特色建筑与历史遗迹', folk: '节庆与民俗', food: '岭南食桌', nature: '自然景观',
    dialect: '方言与地方词语', craft: '墩头蓝织染工坊', history: '地方历史人物与故事',
  }],
  ['region', '地区', {
    'region-gz': '广州', 'region-cz': '潮汕', 'region-fs': '佛山', 'region-mz': '梅州',
    'region-hk': '香港', 'region-mo': '澳门',
  }],
];

test.use({ reducedMotion: 'reduce' });

for (const [width, height] of [[1600, 900], [1920, 1080]]) for (const [section, label, titles] of sections) {
  test(label + '详情共享常驻探索栏，可返回图录对应分类 ' + width, async ({ page }) => {
    test.setTimeout(65000);
    await page.setViewportSize({ width, height });
    const parent = section === 'topics' ? 'topics' : 'regions';
    const category = page.getByRole('navigation', { name: '图录分类' }).getByRole('link', { name: label });
    for (const [id, title] of Object.entries(titles)) {
      await page.goto('/?map=svg&detail=' + id + '#' + section + '/' + id);
      await expect(page.locator('#app h1')).toHaveText('岭南图录');
      await expect(page.locator('#field-sheet h2').first()).toHaveText(title);
      await expect(category).toHaveAttribute('aria-current', 'page');
      await expect(category).toHaveAttribute('href', '#' + parent);
      await expect(page.locator('.lingnan-hud')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    }
    await category.click();
    await expect(page).toHaveURL(new RegExp('#' + parent + '$'));
    await expect(page.locator('#field-sheet h2')).toHaveText(parent === 'topics' ? '建筑与街巷' : '广州');
  });
}

test('详情保留建筑、筹备状态和潮汕图文主线', async ({ page }) => {
  await page.goto('/?map=svg#topics/architecture');
  const sheet = page.locator('#field-sheet');
  await expect(sheet.getByRole('link', { name: /建筑与街巷/ })).toHaveAttribute('href', '#route/route-gz-architecture');
  await expect(sheet).not.toContainText('这个主题暂无资料');
  await page.goto('/?map=svg#topics/nature');
  await expect(sheet.locator('.regions-hint')).toContainText('这个主题暂无资料');
  await page.goto('/?map=svg#region/region-cz');
  await expect(page.getByRole('link', { name: /普宁案例拓展/ })).toHaveCount(0);
  await expect(page.locator('.guide-tabs [aria-current]')).toHaveAttribute('href', '#regions');
  await expect(sheet.locator('a[href="#route/route-yingge-before"]')).toBeVisible();
  await page.goto('/?map=svg#region/region-mo');
  await expect(sheet.locator('h2')).toHaveText('澳门');
  await expect(sheet.locator('.guide-copy')).toHaveText(/\S/);
  await expect(sheet.locator('a[href^="#route/"],a[href^="#scene/"]')).toHaveCount(0);
  await expect(page.locator('.guide-tabs [aria-current]')).toHaveAttribute('href', '#regions');
});
