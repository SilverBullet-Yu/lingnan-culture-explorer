import { expect, test } from '@playwright/test';

const gz = '#explore/guangzhou';
const route = '#route/route-gz-architecture';
const arcade = '#building/arcade-typical';
const hall = '#building/chen-clan-entrance-hall';
const frame = page => page.frameLocator('.food-quiz-frame');
const field = page => page.locator('.gz-explore');
const button = (page, name) => field(page).getByRole('button', { name, exact: true });
const link = (page, name) => field(page).getByRole('link', { name, exact: true });
const marker = page => page.locator('.n-marker[data-code="440100"]');
const snapshot = page => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith('lingnan-') && key !== 'lingnan-travel')));
async function visit(page) {
  await page.goto('/?map=svg#home');
  await marker(page).click();
  await expect(page).toHaveURL(new RegExp(gz + '$'));
  await expect(field(page)).toBeVisible();
}

test.use({ reducedMotion: 'reduce' });
for (const [width, height] of [[1920,1200],[1600,900],[1366,768],[390,844]]) {
  test('广州直入：手记不挪动双热点，改选和再访不写记录 · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#home');
    await expect(marker(page)).toBeVisible();
    const before = await snapshot(page);
    await marker(page).press('Enter');
    await expect(page).toHaveURL(new RegExp(gz + '$'));
    await expect(page.locator('#lingnan-hud-root')).toBeHidden();
    await expect(field(page).locator('.pin:not([aria-pressed=true])')).toHaveCount(2);
    await expect(button(page,'地点手记')).toHaveAttribute('aria-expanded','false');
    await expect(field(page).locator('.action:visible, .book:visible')).toHaveCount(0);
    const boxes = (visibleOnly = false) => field(page).locator('.pin,.beacon,.back,.id,.action:visible').evaluateAll((els,visibleOnly) =>
      els.filter(el => !visibleOnly || getComputedStyle(el).visibility === 'visible').map(el => {
      const {x,y,width,height}=el.getBoundingClientRect();
      return [x,y,width,height];
    }),visibleOnly);
    await field(page).locator('.local .beacon').click();
    await expect(page.locator('.trip-page')).toBeVisible();
    await page.locator('.trip-bar a').click();
    await expect(button(page,'建筑与街巷')).toBeFocused();
    await field(page).evaluate(el => Promise.all([...el.querySelectorAll('img')].map(i => i.decode())));
    const closed = await boxes();
    await button(page,'地点手记').click();
    const book = field(page).locator('.book');
    await expect(book).toContainText('一盅两件');
    await expect(book).toContainText('柱子的哪一侧');
    await expect(book.locator('h3').first()).toHaveCSS('font-family', /KaiTi/);
    expect(await boxes()).toEqual(closed);
    const panel = await book.boundingBox();
    // 竖屏手记取代下方地名，热点和返回入口仍须完整露出。
    const id = field(page).locator('.id');
    await expect(id).toHaveCSS('visibility', width===390 ? 'hidden' : 'visible');
    const visibleBoxes = await boxes(true);
    expect(visibleBoxes).toHaveLength(closed.length - (width===390 ? 1 : 0));
    for (const [x,y,w,h] of visibleBoxes) {
      expect(Math.min(x, y, width-x-w, height-y-h)).toBeGreaterThanOrEqual(-1);
      expect(width===390 ? y+h<=panel.y : x+w<=panel.x).toBe(true);
    }
    await field(page).locator('.food .beacon').click();
    await expect(link(page,'虾饺 · 去食桌')).toBeInViewport({ratio:1});
    await expect(field(page).locator('.local .action')).toHaveCount(0);
    // 在街景空白处落鼠后，仍按手记、选项、地图逐层退出。
    await field(page).locator('.world').click({ position:{ x:12, y:120 } });
    await page.keyboard.press('Escape');
    await expect(button(page,'地点手记')).toBeFocused();
    await expect(id).toBeVisible();
    await expect(button(page,'地方饮食')).toHaveAttribute('aria-pressed','true');
    await page.keyboard.press('Escape');
    await expect(field(page).locator('.action:visible')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(marker(page)).toHaveAttribute('aria-current','location');
    await marker(page).click();
    await expect(field(page).locator('.pin:not([aria-pressed=true])')).toHaveCount(2);
    await expect(button(page,'地点手记')).toBeVisible();
    expect(await snapshot(page)).toEqual(before);
  });
}

test('直接打开广州场景，浏览器往返与刷新后仍能定位原地', async ({page}) => {
  await page.goto('/?map=svg'+gz);
  await button(page,'地点手记').click();
  await button(page,'建筑与街巷').click();
  const back = page.locator('.trip-bar a');
  await expect(back).toHaveAttribute('href',gz);
  await page.goBack();
  await expect(button(page,'建筑与街巷')).toBeFocused();
  await expect(field(page).locator('.book')).toBeVisible();
  await page.goForward();
  await expect(back).toHaveAttribute('href',gz);
  await page.reload();
  await back.click();
  await expect(button(page,'建筑与街巷')).toBeFocused();
  await link(page,'返回地图').click();
  await expect(marker(page)).toHaveAttribute('aria-current','location');
  await expect(marker(page)).toBeFocused();
});

test('个人页续站完成，书签变成写小结后仍回到原入口', async ({page}) => {
  await page.addInitScript(()=>localStorage.setItem('lingnan-progress',JSON.stringify({'route-gz-architecture:arcade-typical':true})));
  await page.goto('/?map=svg#me');
  const bookmark=page.locator('.regions-left .field-blank a.regions-entry').first();
  await expect(bookmark).toHaveAttribute('href',hall);
  await bookmark.click();
  await page.locator('[data-gz-notes]').click();
  await page.locator('[data-gz-opt="2"]').click();
  await page.locator('[data-gz-quiz-submit]').click();
  await expect(page.locator('[data-observed-status]')).toContainText('已保存');
  await page.locator('[data-gz-return]').click();
  await page.locator('.gz-building-bar a').click();
  await expect(bookmark).toHaveAttribute('href',route+'/compare');
  await expect(bookmark).toBeFocused();
});

test('首页继续观察后回到地图原视角', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lingnan-progress',JSON.stringify({'route-gz-architecture:arcade-typical':true})));
  await page.goto('/?map=svg#home');
  const resume = page.locator('#lh-progress .lh-continue');
  await expect(resume).toHaveAttribute('href', hall);
  await page.locator('[data-map-action="zoom-in"]').click();
  await expect(page.locator('#atlas-zoom')).toHaveText('125%');
  await resume.click();
  const back = page.locator('.gz-building-bar a');
  await expect(back).toHaveAttribute('href', '#home');
  await back.click();
  await expect(marker(page)).toBeVisible();
  await expect(page.locator('#atlas-zoom')).toHaveText('125%');
  await expect(marker(page)).toHaveAttribute('aria-current','location');
  await expect(page.locator('#home-location-note')).toBeHidden();
});

test('广州图录经行程续学后返回图录入口', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lingnan-progress',JSON.stringify({'route-gz-architecture:arcade-typical':true})));
  await page.goto('/?map=svg#region/region-gz');
  const entry = page.locator('#field-sheet .regions-entry');
  await entry.click();
  await expect(page.locator('[data-route-next]')).toHaveAttribute('href', hall);
  await page.locator('[data-route-next]').click();
  await page.locator('.gz-building-bar a').click();
  await page.locator('.trip-bar a').click();
  await expect(entry).toBeFocused();
});

test('个人页同址入口：回看路线后焦点回成果区而非左侧书签', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lingnan-progress',JSON.stringify({'route-gz-architecture:arcade-typical':true,'route-gz-architecture:chen-clan-entrance-hall':true}));
    localStorage.setItem('lingnan-route-completed',JSON.stringify({'route-gz-architecture':'2026-12-13T00:00:00.000Z'}));
  });
  await page.goto('/?map=svg#me');
  const result = page.locator('.field-records .record-actions a[href="'+route+'"]');
  await expect(page.locator('.regions-left .field-blank a.regions-entry').first()).toHaveAttribute('href', route);
  await result.click();
  const back = page.locator('.trip-bar a');
  await expect(back).toHaveAttribute('href','#me');
  await back.click();
  await expect(result).toBeFocused();
  await expect(result).toBeInViewport();
});

test('普通返回保留广州原纸图平移和缩放，不弹手记', async ({ page }) => {
  await page.goto('/?map=svg#home');
  await page.locator('[data-map-action="zoom-in"]').click();
  const stage=await page.locator('.immersive-home .atlas-stage').boundingBox();
  const x=stage.x+stage.width*.72, y=stage.y+stage.height*.42;
  const rim=page.locator('#hpm-province-rim');
  const transform=()=>rim.evaluate(el=>el.closest('g[transform]').getAttribute('transform'));
  const old=await transform();
  await page.mouse.move(x,y); await page.mouse.down(); await page.mouse.move(x+75,y+36,{steps:5}); await page.mouse.up();
  const moved=await transform();
  expect(moved).not.toEqual(old);
  await marker(page).click();
  await expect(field(page)).toBeVisible();
  await link(page,'返回地图').click();
  await expect(marker(page)).toBeFocused();
  await expect(page.locator('#atlas-zoom')).toHaveText('125%');
  expect(await transform()).toEqual(moved);
  await expect(page.locator('#home-location-note')).toBeHidden();
});

test('真实作答推进续学：直返、再访、写小结与完成后回看', async ({ page }) => {
  await visit(page);
  const answer = async index => {
    await page.locator('[data-gz-notes]').click();
    await page.locator('[data-gz-opt="'+index+'"]').click();
    await page.locator('[data-gz-quiz-submit]').click();
    await expect(page.locator('[data-observed-status]')).toContainText('已保存');
    await page.locator('[data-gz-return]').click();
  };
  await button(page,'地点手记').click();
  await button(page,'建筑与街巷').click();
  await page.locator('[data-route-next]').click();
  await answer(1);
  await page.reload();
  await page.locator('.gz-building-bar a').click();
  await expect(page.locator('[data-route-next]')).toHaveAttribute('href',hall);
  await page.locator('.trip-bar a').click();
  await expect(button(page,'建筑与街巷')).toBeFocused();
  await expect(field(page).locator('.book')).toBeVisible();
  await link(page,'返回地图').click();
  await marker(page).click();
  await expect(field(page).locator('.pin[aria-pressed=true]')).toHaveCount(0);
  await button(page,'地方饮食').click();
  await expect(link(page,'虾饺 · 去食桌')).toBeVisible();
  await button(page,'建筑与街巷').click();
  await page.locator('[data-route-next]').click();
  await answer(2);
  await page.locator('.gz-building-bar a').click();
  await page.locator('[data-trip-open=compare]').click();
  await expect(page.locator('#gz-compare-text')).toBeVisible();
  await page.locator('#gz-compare-text').fill('骑楼廊道沿街延伸，正门厅的台阶引人入内。');
  await page.locator('[data-arch-compare-submit]').click();
  await expect(page.locator('[data-arch-outcome]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-trip-open=compare]')).toBeFocused();
});

test('完整行程先选第二站再换第一站，返回仍定位第二站', async ({ page }) => {
  await visit(page);
  await button(page,'建筑与街巷').click();
  await expect(page.locator('.trip-page')).toBeVisible();
  const original=page.locator('.gz-stops a[href="'+hall+'"]');
  await original.click();
  await page.locator('.gz-station-step a[href="'+arcade+'"]').click();
  await expect(page.locator('[data-observed]')).toHaveAttribute('data-observed','arcade-typical');
  await page.locator('.gz-building-bar a').click();
  await expect(original).toBeFocused();
  await expect(original).toBeInViewport();
  await page.locator('.trip-bar a').click();
  await expect(button(page,'建筑与街巷')).toBeFocused();
});

test('逆序旧档和跨页保存只更新动作，不夺走选项或手记焦点', async ({page,context}) => {
  await page.addInitScript(()=>localStorage.setItem('lingnan-progress',JSON.stringify({'route-gz-architecture:chen-clan-entrance-hall':true})));
  await visit(page);
  await expect(button(page,'建筑与街巷')).toHaveAttribute('data-destination',route);
  await button(page,'地点手记').click();
  const peer=await context.newPage();
  await peer.goto('/?map=svg#home');
  await peer.evaluate(()=>localStorage.setItem('lingnan-progress',JSON.stringify({'route-gz-architecture:chen-clan-entrance-hall':true,'route-gz-architecture:arcade-typical':true})));
  await expect(button(page,'收起')).toBeFocused();
  await button(page,'建筑与街巷').click();
  await expect(page.locator('[data-route-next]')).toHaveAttribute('href',route+'/compare');
  await peer.close();
});

test('广州虾饺引入同一食桌：关图鉴、取消退局、确认退局与离桌分层',async({page})=>{
  await visit(page);
  await button(page,'地方饮食').click();
  await link(page,'虾饺 · 去食桌').click();
  const game=frame(page);
  await expect(game.locator('.start')).toContainText('虾饺');
  await expect(game.locator('#stat-time')).toHaveCount(0);
  await game.locator('#btn-gallery-start').click();
  await game.locator('[data-act="close-gallery"]').click();
  await game.locator('#btn-start').click();
  const time=game.locator('#stat-time b');
  const exit=game.locator('[data-act="exit"]');
  await exit.click();
  const beforeCancel=await time.innerText();
  await game.getByRole('button',{name:'继续答题'}).click();
  await expect(exit).toBeFocused();
  await expect(time).not.toHaveText(beforeCancel);
  await game.locator('[data-act="exit"]').click();
  await game.getByRole('dialog').getByRole('button',{name:'退出本局'}).click();
  await expect(game.locator('#btn-start')).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('lingnan-food-quiz-settlement'))).toBeNull();
  await expect(game.locator('.result-big')).toHaveCount(0);
  await page.reload();
  await game.locator('.back-map').click();
  await expect(button(page,'地方饮食')).toBeFocused();
  await expect(link(page,'虾饺 · 去食桌')).toBeVisible();
  expect(await snapshot(page)).toEqual({});
});

for (const hash of ['#topics/food','#me','#culture/guangfu']) {
  test('共享食桌回到原选择：'+hash, async ({page})=>{
    await page.goto('/?map=svg'+hash);
    if(hash.startsWith('#culture'))await page.locator('[data-culture-topic="food"]').click();
    const entry=page.locator('#app a[href="#food-quiz"]').first();
    await entry.click();
    await frame(page).locator('#btn-gallery-start').click();
    await frame(page).locator('.back-map').click();
    await expect(page).toHaveURL(new RegExp('map=svg'+hash+'$'));
    await expect(entry).toBeFocused();
    if(hash.startsWith('#culture'))await expect(page.locator('[data-culture-topic="food"]')).toHaveAttribute('aria-pressed','true');
  });
}
