import { expect, test } from '@playwright/test';

const gz = '#region/region-gz';
const cz = '#region/region-cz';
const west = '#route/route-gz-city-life';
const folk = '#route/route-yingge-before';
const gzStops = ['route-gz-architecture:arcade-typical', 'route-gz-architecture:chen-clan-entrance-hall', 'scene-gz-xiguan', 'scene-gz-street'];
const czStops = ['scene-cz-yingge-role', 'scene-cz-yingge-team', 'scene-cz-yingge-legacy'];
const open = (page, hash) => page.goto('/?map=svg' + hash);
const endsAt = (page, hash) => expect.poll(() => new URL(page.url()).hash).toBe(hash);
const app = page => page.locator('#app');
const resume = page => page.locator('#lh-progress .lh-continue[href]');

for (const width of [1366, 390]) {
  test.describe('地区导航 ' + width + 'px', () => {
    test.use({ viewport: { width, height: 850 } });

    test('地区索引和首页地点手记进入同一个地区首页', async ({ page }) => {
      for (const [name, marker, hash] of [['广州', '广州 · 建筑', gz], ['潮汕', '普宁 · 英歌', cz]]) {
        await open(page, '#regions');
        await page.getByRole('button', { name: new RegExp('^' + name + ' 已开放') }).click();
        const district = page.locator('#regions-journal').getByRole('link', { name: new RegExp('进入' + name) });
        await expect(district).toHaveAttribute('href', hash);
        await district.click();
        await endsAt(page, hash);
        await app(page).getByRole('link', { name: /返回地区资料/ }).click();
        await endsAt(page, '#regions');
        await open(page, '#home');
        await page.getByRole('button', { name: marker, exact: true }).click();
        await page.locator('#home-location-note').getByRole('link', { name: new RegExp('进入' + name) }).click();
        await endsAt(page, hash);
      }
    });

    test('图文从地区进路线再进站点，且按父级返回', async ({ page }) => {
      for (const [district, route, entry, station, districtName] of [[gz, west, /进入西关生活手记/, '#scene/scene-gz-xiguan', '广州'], [cz, folk, /进入路线/, '#scene/scene-cz-yingge-role', '潮汕']]) {
        await open(page, district);
        await app(page).getByRole('link', { name: entry }).click();
        await endsAt(page, route);
        await app(page).getByRole('link', { name: '开始第一站' }).click();
        await endsAt(page, station);
        await app(page).locator('.crumb, .crumb2').getByRole('link', { name: /返回.*路线/ }).click();
        await endsAt(page, route);
        await app(page).locator('.crumb, .crumb2').getByRole('link', { name: new RegExp('返回' + districtName) }).click();
        await endsAt(page, district);
      }
      await app(page).getByRole('link', { name: /进入英歌上场前的普宁案例拓展/ }).click();
      await endsAt(page, '#yingge');
      await app(page).getByRole('link', { name: /返回潮汕地区/ }).click();
      await endsAt(page, cz);
    });

    test('地区续学只指向本区，完成本站点后不回退到其他地区', async ({ page }) => {
      await open(page, gz);
      await expect(resume(page)).toHaveAttribute('href', '#building/arcade-typical');
      await open(page, cz);
      await expect(resume(page)).toHaveAttribute('href', '#scene/scene-cz-yingge-role');
      for (const [district, other, completed, next] of [[gz, cz, gzStops, '#scene/scene-cz-yingge-role'], [cz, gz, czStops, '#building/arcade-typical']]) {
        await page.evaluate(ids => localStorage.setItem('lingnan-progress', JSON.stringify(Object.fromEntries(ids.map(id => [id, true])))), completed);
        await page.reload();
        for (const [hash, href] of [[district, null], [other, next], ['#home', next]]) {
          await open(page, hash);
          if (href) await expect(resume(page)).toHaveAttribute('href', href);
          else {
            await expect(page.locator('#lh-progress')).toContainText('本区站点已走完');
            await expect(resume(page)).toHaveCount(0);
          }
        }
      }
    });

    test('图文路线完成后只返回本区，不推荐跨区路线', async ({ page }) => {
      await page.addInitScript(() => {
        const at = '2026-12-04T00:00:00.000Z';
        localStorage.setItem('lingnan-progress', JSON.stringify(Object.fromEntries(['gz-xiguan','gz-street','cz-yingge-role','cz-yingge-team','cz-yingge-legacy'].map(id => ['scene-' + id, true]))));
        localStorage.setItem('lingnan-task-results', JSON.stringify(Object.fromEntries(['gz-2','gz-3','cz-1','cz-2','cz-3'].map(id => ['task-' + id, { answer: 0, at }]))));
        localStorage.setItem('lingnan-route-completed', JSON.stringify({ 'route-gz-city-life': at, 'route-yingge-before': at }));
      });
      for (const [route, district, otherRoute] of [[west, gz, folk], [folk, cz, west]]) {
        await open(page, route);
        const banner = app(page).locator('.banner');
        await expect(banner).toBeVisible();
        await expect(banner.locator('a[href="' + otherRoute + '"]')).toHaveCount(0);
        await banner.getByRole('link', { name: /返回.*地区/ }).click();
        await endsAt(page, district);
      }
    });
  });
}
