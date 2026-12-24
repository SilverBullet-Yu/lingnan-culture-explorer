import { test, expect } from '@playwright/test';
import { RECIPES, RECIPE_MAP, REGIONS, displayNameOf } from '../../src/food/data/recipes.js';

test.use({ reducedMotion: 'reduce' });

async function openTable(page, ids = []) {
  await page.clock.install();
  await page.addInitScript(unlocked => {
    localStorage.setItem('lingnan-food-quiz-unlocked', JSON.stringify(unlocked));
    Math.random = () => 0;
  }, ids);
  await page.goto('/food-quiz.html');
}

for (const [id, ingredient] of [['yuefu-laohuotang', '萝卜'], ['hakka-ban', '萝卜干']]) {
  test('食桌选料和图鉴区分' + ingredient, async ({ page }) => {
    const target = RECIPE_MAP[id];
    await openTable(page, RECIPES.filter(dish => dish.id !== id).map(dish => dish.id));
    await page.locator('#btn-start').click();
    const hand = name => page.locator('.bag').getByRole('button', { name, exact: true });
    const art = hand(ingredient).locator('.ingredient.pantry');
    await expect(art).toBeVisible();
    const position = await art.evaluate(el => parseFloat(getComputedStyle(el).backgroundPositionX));
    expect(position).toBeCloseTo(ingredient === '萝卜' ? 100 : 1000 / 11, 2);
    for (const name of target.ingredients) await hand(name).click();
    await page.locator('[data-region="' + target.region + '"]').click();
    await page.locator('.submit-btn').click();
    await expect(page.getByRole('dialog')).toContainText(target.name);
    await page.locator('[data-act=culture-ok]').click();
    await page.clock.fastForward(61000);
    await page.locator('[data-act=gallery]').click();
    await page.locator('.gcard[data-id="' + id + '"]').click();
    await expect(page.locator('.gallery .recipe-list')).toContainText(target.ingredients.join(''));
  });
}

async function checkGalleryCounts(page, unlocked) {
  const gallery = page.locator('.gallery');
  const remaining = RECIPES.length - unlocked;
  await expect(gallery.locator('.catalogue .locked')).toHaveCount(0);
  await expect(gallery.locator('.gcard')).toHaveCount(unlocked);
  await expect(gallery.locator('.index h1')).toContainText('已解锁 ' + unlocked + ' / ' + RECIPES.length + ' 道');
  const label = remaining ? '还有 ' + remaining + ' 道菜待发现' : '全部解锁';
  await expect(gallery.locator('.index footer').getByText(label, { exact: true })).toBeVisible();
}

async function checkBounds(page) {
  const bad = await page.evaluate(() => {
    const failed = [];
    if (document.documentElement.scrollWidth > innerWidth) failed.push('横向溢出');
    const items = document.querySelectorAll('.scene button, .scene a, .scene h1, .scene img, .scene .stats, .scene .empty-result');
    for (const el of items) {
      if (!el.getClientRects().length) continue;
      const box = el.getBoundingClientRect();
      if (box.left < -1 || box.right > innerWidth + 1 ||
        (!el.closest('.catalogue,.served-list') && (box.top < -1 || box.bottom > innerHeight + 1))) {
        failed.push(el.className || el.tagName);
      }
    }
    return failed;
  });
  expect(bad).toEqual([]);
}

for (const [width, height] of [
  [1024, 768], [1093, 540], [1093, 615], [1280, 640], [1280, 800], [1366, 768], [1536, 864], [1600, 900],
  [1920, 1080], [1920, 1200], [2560, 1440], [3440, 1440],
]) {
  test('食桌四幕、玩法说明与零分空局 ' + width + '×' + height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openTable(page);
    await expect(page.locator('.start .journal')).toBeVisible();
    await checkBounds(page);
    const help = page.getByRole('button', { name: '玩法说明' });
    await help.press('Enter');
    await expect(page.getByRole('dialog')).toContainText('60 秒');
    await page.keyboard.press('Escape');
    await expect(help).toBeFocused();
    await page.locator('#btn-start').click();
    await expect(page.locator('.basket button')).toHaveCount(7);
    await expect(page.locator('.stoves [aria-pressed=true]')).toHaveCount(0);
    await checkBounds(page);
    await page.clock.fastForward(61000);
    await expect(page.locator('.empty-result')).toBeVisible();
    await expect(page.locator('.answered-item')).toHaveCount(0);
    await checkBounds(page);
    await page.locator('[data-act=gallery]').click();
    await checkGalleryCounts(page, 0);
    await expect(page.locator('.gallery img')).toHaveCount(0);
    await checkBounds(page);
    await page.locator('[data-act=close-gallery]').click();
    await expect(page.locator('.empty-result')).toBeVisible();
    await expect(page.locator('[data-act=gallery]')).toBeFocused();
  });
}

test('五槽点选、指定槽拖入、撤回与键盘合成', async ({ page }) => {
  const target = RECIPES.find(recipe => recipe.ingredients.length === 5);
  await openTable(page, RECIPES.filter(d => d !== target).map(d => d.id));
  await page.locator('#btn-start').click();
  await expect(page.locator('.dish-name')).toHaveText(displayNameOf(target));
  await expect(page.locator('.slot')).toHaveCount(5);
  const hand = name => page.locator('.bag').getByRole('button', { name, exact: true });
  const last = page.locator('[data-slot="4"]');
  await hand(target.ingredients[0]).dragTo(last);
  await expect(last).toContainText(target.ingredients[0]);
  await expect(page.locator('.ghost')).toHaveCount(0);
  await last.press('Enter');
  await expect(hand(target.ingredients[0])).toBeVisible();
  for (const ingredient of target.ingredients) await hand(ingredient).press('Enter');
  await page.locator('[data-region="' + target.region + '"]').press('Space');
  await expect(page.locator('.stoves [aria-pressed=true]')).toHaveCount(1);
  await page.locator('.submit-btn').press('Enter');
  await expect(page.getByRole('dialog')).toContainText(target.name);
  await page.locator('[data-act=culture-ok]').click();
  await page.clock.fastForward(61000);
  await expect(page.locator('.answered-item img')).toHaveCount(1);
  await page.locator('[data-act=gallery]').click();
  const card = page.locator('[data-id="' + target.id + '"]');
  await card.press('Enter');
  await expect(page.locator('.gallery .recipe')).toContainText(target.name);
  await expect(page.locator('.gallery .recipe-list')).toContainText(target.ingredients.join(''));
  await page.locator('[data-act=close-gallery]').click();
  await expect(page.locator('.result-big')).toBeVisible();
});

test('图鉴只显示已解锁食谱，关闭后回开场', async ({ page }) => {
  const dish = RECIPES[0];
  await openTable(page, [dish.id]);
  await page.locator('#btn-gallery-start').click();
  await checkGalleryCounts(page, 1);
  await expect(page.locator('.recipe')).toContainText(dish.culture);
  await expect(page.locator('.gallery')).not.toContainText(RECIPES[1].name);
  await page.locator('[data-act=close-gallery]').click();
  await expect(page.locator('#btn-gallery-start')).toBeFocused();
});

test('桌面图鉴开页定位与滚动选读，全部解锁后移除锁定提示', async ({ page }) => {
  await openTable(page, RECIPES.map(dish => dish.id));
  await page.locator('#btn-gallery-start').press('Enter');
  const selected = page.locator('.gcard[aria-pressed=true]');
  await expect(selected).toBeFocused();
  await checkGalleryCounts(page, RECIPES.length);
  await expect(page.locator('.index footer')).not.toContainText('未解锁');
  const last = RECIPES.at(-1);
  const card = page.locator('[data-id="' + last.id + '"]');
  await card.press('Enter');
  await expect(card).toBeFocused();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.detail h2')).toHaveText(last.name);
  await expect(page.locator('.detail p')).toHaveText(last.culture);
  await expect(page.locator('.catalogue h3').last()).toBeInViewport();
  await expect(page.locator('.catalogue h3').last()).toContainText(last.region);
});

test('从开场翻看多道历史菜谱，地区计数和右页选料保持正确', async ({ page }) => {
  const dishes = ['chaoshan-guotiao', 'yuefu-changfen', 'yuefu-yutoudoufutang', 'hakka-niangdoufu']
    .map(id => RECIPE_MAP[id]);
  await page.setViewportSize({ width: 1280, height: 800 });
  await openTable(page, dishes.map(dish => dish.id));
  await page.locator('#btn-gallery-start').click();
  await checkGalleryCounts(page, dishes.length);
  for (const { id } of REGIONS) {
    const unlocked = dishes.filter(dish => dish.region === id).length;
    const total = RECIPES.filter(dish => dish.region === id).length;
    await expect(page.locator('.catalogue h3').filter({ hasText: id })).toHaveText(id + ' ' + unlocked + ' / ' + total);
  }

  const detail = page.locator('.gallery .detail');
  const footerButtons = page.locator('.gallery .recipe footer').getByRole('button');
  await expect(footerButtons).toHaveCount(2);
  for (const dish of dishes) {
    const card = page.locator('.gcard[data-id="' + dish.id + '"]');
    await card.click();
    await expect(page.locator('.gcard[aria-pressed=true]')).toHaveCount(1);
    await expect(card).toHaveAttribute('aria-pressed', 'true');
    await expect(detail.getByRole('heading', { name: dish.name, exact: true })).toBeVisible();
    await expect(detail.getByText('游戏选料', { exact: true })).toBeVisible();
    await expect(detail.getByText('本局选料', { exact: true })).toHaveCount(0);
    await expect(detail.locator('.recipe-list')).toHaveText(dish.ingredients.join(''));

    const content = detail.locator('h2, img, p, .recipe-list');
    const bottoms = await content.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().bottom));
    const buttonTops = await footerButtons.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
    expect(Math.max(...bottoms), dish.name + '右页内容不应与底部按钮重叠').toBeLessThanOrEqual(Math.min(...buttonTops) + 1);
    await checkBounds(page);
  }
  await page.locator('[data-act=close-gallery]').click();
  await expect(page.locator('#btn-gallery-start')).toBeFocused();
});

test('拖动过程不产生额外可操作按钮，窗口失焦即取消', async ({ page }) => {
  await openTable(page);
  await page.locator('#btn-start').click();
  const start = await page.locator('.ing-card').first().boundingBox();
  const end = await page.locator('.slot').first().boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  try {
    await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2);
    await expect(page.locator('.ghost')).toHaveAttribute('inert', '');
    await expect(page.locator('.slot.over')).toHaveCount(1);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expect(page.locator('.ghost, .slot.over')).toHaveCount(0);
  } finally {
    await page.mouse.up();
  }
  await expect(page.locator('.ing-card')).toHaveCount(7);
  await expect(page.locator('.slot.filled')).toHaveCount(0);
});

async function answerTable(frame, dish) {
  for (const item of dish.ingredients) {
    await frame.locator('.bag').getByRole('button', { name: item, exact: true }).click();
  }
  await frame.locator('[data-region="' + dish.region + '"]').click();
  await frame.locator('.submit-btn').click();
}

test('主站食桌在写入首道成品后仍能读文化卡并继续下一题', async ({ page }) => {
  await page.goto('/?map=svg#food-quiz');
  const frame = page.frameLocator('.food-quiz-frame');
  await frame.locator('#btn-start').click();
  const name = await frame.locator('.dish-name').innerText();
  const dish = RECIPES.find(item => displayNameOf(item) === name);
  await answerTable(frame, dish);
  await expect(frame.locator('.modal h2')).toHaveText(dish.name);
  await frame.locator('[data-act=culture-ok]').click({ timeout: 5000 });
  await expect(frame.locator('.round')).toContainText('第 2 题');
  await expect(frame.locator('.stats')).toContainText('100');
});

test('倒计时结束立即收起尚未放下的拖动副本', async ({ page }) => {
  await openTable(page);
  await page.locator('#btn-start').click();
  await page.locator('.ing-card').first().hover();
  await page.mouse.down();
  try {
    await page.mouse.move(600, 360);
    await expect(page.locator('.ghost')).toBeVisible();
    await page.clock.fastForward(61000);
    await expect(page.locator('.result-big')).toBeVisible();
    await expect(page.locator('.ghost')).toHaveCount(0);
  } finally {
    await page.mouse.up();
  }
});

test('另一页清空学习记录后，离开旧图鉴且下局不会恢复旧菜', async ({ page, context }) => {
  const oldDish = RECIPES.find(dish => dish.difficulty === '冷门');
  const peer = await context.newPage();
  // 在个人页读取记录前准备已解锁的菜品，有记录时数据管理直接展开。
  await peer.goto('/assets/red-sail-book.png');
  await peer.evaluate(id => localStorage.setItem('lingnan-food-quiz-unlocked', JSON.stringify([id])), oldDish.id);
  await peer.goto('/?map=svg#me');
  await expect(peer.locator('#clear-all')).toBeVisible();
  await page.goto('/?map=svg#food-quiz');
  const frame = page.frameLocator('.food-quiz-frame');
  await frame.locator('#btn-gallery-start').click();
  await expect(frame.locator('.detail h2')).toHaveText(oldDish.name);
  await peer.locator('#clear-all').click();
  await peer.locator('.journey-confirm [value=accept]').click();
  await expect(frame.locator('#btn-start')).toBeVisible();
  await frame.locator('#btn-start').click();
  const name = await frame.locator('.dish-name').innerText();
  const target = RECIPES.find(dish => displayNameOf(dish) === name);
  await answerTable(frame, target);
  await expect(frame.locator('.modal h2')).toHaveText(target.name);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-food-quiz-unlocked')))).toEqual([target.id]);
});

test('另一页先解锁菜品时，当前食桌保留题目并显示两页的成品和最高分', async ({ page, context }) => {
  await page.clock.install();
  await page.goto('/?map=svg#food-quiz');
  const frame = page.frameLocator('.food-quiz-frame');
  await frame.locator('#btn-start').click();
  const name = await frame.locator('.dish-name').innerText();
  const dish = RECIPES.find(item => displayNameOf(item) === name);
  const peer = await context.newPage();
  await peer.goto('/food-quiz.html');
  const other = RECIPES.find(item => item.id !== dish.id);
  await peer.evaluate(id => {
    localStorage.setItem('lingnan-food-quiz-unlocked', JSON.stringify([id]));
    localStorage.setItem('lingnan-food-quiz-highscore', '370');
  }, other.id);
  await expect(frame.locator('.dish-name')).toHaveText(name);
  await answerTable(frame, dish);
  await frame.locator('[data-act=culture-ok]').click();
  await page.clock.fastForward(61000);
  await expect(frame.locator('.result-stats')).toContainText('370 分');
  await frame.locator('[data-act=gallery]').click();
  await expect(frame.locator('.gcard')).toHaveCount(2);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-food-quiz-unlocked')));
  expect(new Set(saved)).toEqual(new Set([dish.id, other.id]));
});
