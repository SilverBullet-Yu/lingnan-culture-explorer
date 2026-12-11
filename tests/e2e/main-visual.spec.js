import { test, expect } from '@playwright/test';

const inner = '/?map=svg#route';
test('手机手记目录：五个入口可达，不超出视口', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(inner);
  const trigger = page.locator('#lh-menu-btn');
  await trigger.click();
  const nav = page.locator('#lh-menu nav');
  await expect(nav.getByRole('link')).toHaveCount(5);
  for (const link of await nav.getByRole('link').all()) await expect(link).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await nav.getByRole('link', { name: '主题索引' }).click();
  await expect(page.getByRole('heading', { name: '主题索引', exact: true })).toBeVisible();
  await expect(page.locator('#lh-menu')).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

for (const [width,height] of [[1440,900],[390,844]]) {
  test('沉浸首页地名、目录和工具均落在首屏 '+width, async ({ page }) => {
    await page.setViewportSize({width,height});
    await page.goto('/');
    const map=page.locator('.home-paper-map');
    await expect(map).toBeVisible({timeout:10000});
    const labels=map.locator('text[data-city]');
    await expect(labels).toHaveCount(23);
    for(const e of [page.locator('#atlas-heading'),page.locator('.n-dir'),page.locator('.n-tools'),labels.filter({hasText:/^香港$|^澳门$/})]){
      for(const el of await e.all()){
        const b=await el.boundingBox();
        expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(width);
        expect(b.y).toBeGreaterThanOrEqual(0);expect(b.y+b.height).toBeLessThanOrEqual(height);
      }
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}

test('图文路线列表保留进度，潮汕地区可进入三站图文详情', async ({ page }) => {
  await page.goto('/?map=svg#route');
  await page.locator('details.field-catalog summary').click();
  const list = page.getByRole('link', { name: /英歌上场前.*未开始/ });
  await expect(list).toContainText('站点 0/3');
  await expect(list).toHaveClass(/route-card/);
  await expect(list).toHaveAttribute('href', '#route/route-yingge-before');
  await page.goto('/?map=svg#region/region-cz');
  const region = page.locator('.gz-categories a[href="#route/route-yingge-before"]');
  await expect(region).toHaveAttribute('href', '#route/route-yingge-before');
  await region.click();
  await page.getByRole('link', { name: '开始第一站' }).click();
  const navigator = page.locator('.navigator a');
  await expect(navigator).toHaveCount(3);
  for (const [i, id] of ['role', 'team', 'legacy'].entries()) {
    await expect(navigator.nth(i)).toHaveAttribute('href', '#scene/scene-cz-yingge-' + id);
  }
  await expect(page.locator('.crumb2 a').last()).toHaveAttribute('href', '#route/route-yingge-before');
});
