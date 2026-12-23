import { expect, test } from '@playwright/test';

const gz = '#region/region-gz';
const cz = '#region/region-cz';
const architecture = '#route/route-gz-architecture';
const folk = '#route/route-yingge-before';
const gzStops = ['route-gz-architecture:arcade-typical', 'route-gz-architecture:chen-clan-entrance-hall'];
const czStops = ['scene-cz-yingge-role', 'scene-cz-yingge-team', 'scene-cz-yingge-legacy'];
const open = (page, hash) => page.goto('/?map=svg' + hash);
const endsAt = (page, hash) => expect.poll(() => new URL(page.url()).hash).toBe(hash);
const app = page => page.locator('#app');
const districtEntry = page => page.locator('#field-sheet .regions-entry');
const resume = page => page.locator('#lh-progress .lh-continue[href]');

for (const [width, height] of [[1366, 768], [1920, 1080]]) {
  test.describe('地区导航 ' + width + 'px', () => {
    test.use({ viewport: { width, height }, reducedMotion: 'reduce' });

    for (const [name, marker, district, place, activity, route] of [
      ['广州', '广州', gz, '#explore/guangzhou', '建筑与街巷', architecture],
      ['潮汕', '普宁 · 英歌', cz, '#explore/chaoshan', '民俗文化', folk],
    ]) {
      test(name + '图录和首页地点通向同一行程，按各自来源返回', async ({ page }) => {
        await open(page, '#regions');
        const tab = page.locator('.regions-tabs').getByRole('link', { name: new RegExp('^' + name) });
        await expect(tab).toHaveAttribute('href', district);
        await tab.click();
        await endsAt(page, district);
        await expect(tab).toHaveAttribute('aria-current', 'page');
        await expect(districtEntry(page)).toHaveAttribute('href', route);
        await districtEntry(page).click();
        await endsAt(page, route);
        await app(page).getByRole('link', { name: '返回' + name + '地区' }).click();
        await endsAt(page, district);
        await expect(districtEntry(page)).toBeFocused();
        await page.getByRole('link', { name: '返回文化地图' }).click();
        await endsAt(page, '#home');
        await page.getByRole('button', { name: marker, exact: true }).click();
        await endsAt(page, place);
        await app(page).getByRole('button', { name: activity, exact: true }).click();
        await endsAt(page, route);
        await app(page).getByRole('link', { name: '返回' + name, exact: true }).click();
        await endsAt(page, place);
        await expect(app(page).getByRole('button', { name: activity, exact: true })).toBeFocused();
        await app(page).getByRole('link', { name: '返回地图', exact: true }).click();
        await endsAt(page, '#home');
        const current = app(page).getByRole('button', { name: marker, exact: true });
        await expect(current).toBeFocused();
        await expect(current).toHaveAttribute('aria-current', 'location');
        await expect(app(page).locator('.n-marker[aria-current="location"]')).toHaveCount(1);
      });
    }

    test('潮汕图文从地区进路线再进站点，且按父级返回', async ({ page }) => {
      await open(page, cz);
      await app(page).getByRole('link', { name: /英歌上场前/ }).click();
      await endsAt(page, folk);
      await app(page).getByRole('link', { name: '从首站开始' }).click();
      await endsAt(page, '#scene/scene-cz-yingge-role');
      await app(page).getByRole('link', { name: '返回路线' }).click();
      await endsAt(page, folk);
      await expect(app(page).locator('.gz-stops a[aria-current="step"]')).toBeFocused();
      await app(page).getByRole('link', { name: '返回潮汕地区' }).click();
      await endsAt(page, cz);
      await expect(app(page).locator('#field-sheet h2')).toHaveText('潮汕');
      await page.getByRole('navigation', { name: '图录分类' }).getByRole('link', { name: '地区' }).click();
      await endsAt(page, '#regions');
    });

    for (const [name, district, route, completed, finish, other, otherRoute, first] of [
      ['广州', gz, architecture, gzStops, architecture + '/compare', cz, folk, '#scene/scene-cz-yingge-role'],
      ['潮汕', cz, folk, czStops, '#scene/scene-cz-yingge-role/task', gz, architecture, '#building/arcade-typical'],
    ]) {
      test(name + '站点完成后仅本区与首页引导收尾，另一区仍从首站开始', async ({ page }) => {
        await page.addInitScript(ids => {
          localStorage.setItem('lingnan-progress', JSON.stringify(Object.fromEntries(ids.map(id => [id, true]))));
        }, completed);
        for (const [hash, target, next] of [[district, route, finish], [other, otherRoute, first]]) {
          await open(page, hash);
          await expect(resume(page)).toHaveCount(0);
          await expect(districtEntry(page)).toHaveAttribute('href', target);
          await districtEntry(page).click();
          await endsAt(page, target);
          await expect(app(page).locator('[data-route-next]')).toHaveAttribute('href', next);
        }
        await open(page, '#home');
        await expect(resume(page)).toHaveAttribute('href', finish);
        await resume(page).click();
        await endsAt(page, finish);
      });
    }

    test('图文路线完成后只返回本区，不推荐跨区路线', async ({ page }) => {
      await page.addInitScript(ids => {
        const at = '2026-12-04T00:00:00.000Z';
        localStorage.setItem('lingnan-progress', JSON.stringify(Object.fromEntries(ids.map(id => [id, true]))));
        localStorage.setItem('lingnan-task-results', JSON.stringify(Object.fromEntries(['cz-1','cz-2','cz-3'].map(id => ['task-' + id, { answer: 0, at }]))));
        localStorage.setItem('lingnan-route-completed', JSON.stringify({ 'route-yingge-before': at }));
      }, czStops);
      await open(page, cz);
      await districtEntry(page).click();
      await endsAt(page, folk);
      await app(page).getByRole('button', { name: '学习手记' }).click();
      const banner = page.getByRole('dialog', { name: /英歌上场前/ }).locator('.gz-banner');
      await expect(banner).toBeVisible();
      await expect(banner).toContainText('「英歌上场前」已完成');
      await expect(banner.locator('a[href="' + architecture + '"], a[href="' + gz + '"]')).toHaveCount(0);
      await banner.getByRole('link', { name: /返回潮汕地区/ }).click();
      await endsAt(page, cz);
      await expect(districtEntry(page)).toBeFocused();
    });
  });
}
