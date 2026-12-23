/* 美食合成猜菜接入：路由内嵌独立页面、外壳豁免、返回链接与「我的探索」记录区。 */
import { expect, test } from '@playwright/test';
import { RECIPES, REGIONS, comboKey, displayNameOf } from '../../src/food/data/recipes.js';

async function startQuiz(page, lockedIds = []) {
  await page.clock.install();
  await page.addInitScript(ids => {
    localStorage.setItem('lingnan-food-quiz-unlocked', JSON.stringify(ids));
    Math.random = () => 0;
  }, RECIPES.map(r => r.id).filter(id => !lockedIds.includes(id)));
  await page.goto('/food-quiz.html');
  await page.locator('#btn-start').click();
}

async function answerCorrectly(page) {
  const name = await page.locator('.dish-name').innerText();
  const recipe = RECIPES.find(r => displayNameOf(r) === name);
  for (const ingredient of recipe.ingredients) {
    await page.locator('.bag').getByText(ingredient, { exact: true }).click();
  }
  await page.locator(`[data-region="${recipe.region}"]`).click();
  await page.locator('.submit-btn').press('Enter');
}

for (const [route, city, region] of [
  ['guangzhou', '广州', '广府'],
  ['chaoshan', '潮汕', '潮汕'],
  ['heyuan', '河源', '客家'],
]) {
  test(`${city}地方饮食只抽${region}菜，全部解锁、再来一局和刷新后仍保留地区`, async ({ page }) => {
    await page.clock.install();
    await page.goto(`/?map=svg#explore/${route}`);
    await page.locator('.food .beacon').click();
    await page.locator('#gz-food a').click();
    const table = page.frameLocator('.food-quiz-frame');
    const local = RECIPES.filter(r => r.region === region).map(displayNameOf);
    await expect(table.getByText(`这一桌只上${region}菜`, { exact: false })).toBeVisible();
    const target = table.locator('.dish-name');
    await table.locator('#btn-start').click();
    const seen = new Set();
    for (let i = 0; i < local.length; i++) {
      const name = await target.innerText();
      expect(local).toContain(name);
      expect(seen.has(name)).toBe(false);
      seen.add(name);
      await answerCorrectly(table);
      await table.locator('[data-act="culture-ok"]').click();
    }
    expect(local).toContain(await target.innerText());
    await page.clock.fastForward(61000);
    await table.locator('[data-act="restart"]').click();
    expect(local).toContain(await target.innerText());
    await page.reload();
    await table.locator('#btn-start').click();
    expect(local).toContain(await target.innerText());
  });
}

test('文化卡隔离底层提交，关闭后恢复下一题焦点', async ({ page }) => {
  await startQuiz(page);
  await answerCorrectly(page);
  const next = page.locator('[data-act="culture-ok"]');
  const submit = page.locator('.submit-btn');
  await submit.dispatchEvent('click');
  await expect(page.locator('.stats .stat').filter({ hasText: '分数' }).locator('b')).toHaveText('100');
  await expect(next).toBeFocused();
  await submit.focus();
  await expect(next).toBeFocused();
  await page.clock.fastForward(61000);
  await page.keyboard.press('Enter');
  await expect(submit).toBeFocused();
  await expect(page.locator('.round')).toContainText('第 2 题');
});

test('鱼丸选错灶台且混入干扰项时只指出多余食材', async ({ page }) => {
  await startQuiz(page, ['chaoshan-yuwan']);
  await expect(page.locator('.dish-name')).toHaveText('鱼丸');
  const extra = (await page.locator('.bag .label').allTextContents()).find(i => !['海鱼', '面粉'].includes(i));
  for (const item of ['海鱼', extra]) await page.locator('.bag').getByText(item, { exact: true }).click();
  await page.locator('[data-region="广府"]').click();
  await page.locator('.submit-btn').click();
  await expect(page.locator('.toast')).toContainText(extra);
  await expect(page.locator('.toast')).not.toContainText(/海鱼|面粉/);
});

test('演示食材与选中灶台对应题库中的同一道菜', async ({ page }) => {
  await page.goto('/food-quiz.html');
  const ingredients = await page.locator('.tut-chip i').allTextContents();
  const stove = await page.locator('.tut-stove.on').innerText();
  const region = REGIONS.find(r => r.label === stove);
  expect(RECIPES.some(r => r.region === region.id && comboKey(r.ingredients) === comboKey(ingredients))).toBe(true);
});

test('零分结算打开图鉴后返回本局结算', async ({ page }) => {
  await startQuiz(page);
  await page.clock.fastForward(61000);
  await page.locator('[data-act="gallery"]').click();
  await page.locator('[data-act="close-gallery"]').click();
  await expect(page.locator('.result-big .score')).toHaveText('0 分');
});

test('重复答对累计次数和分数，结算菜品去重', async ({ page }) => {
  await startQuiz(page);
  // 全部解锁后固定抽候选首项，前三题依次为甲、乙、甲。
  for (let i = 0; i < 3; i++) {
    await answerCorrectly(page);
    await page.locator('[data-act="culture-ok"]').click();
  }
  await expect(page.locator('.stats')).toContainText('答对 3');
  await page.clock.fastForward(61000);
  await expect(page.locator('.score')).toHaveText('370 分');
  await expect(page.locator('.result-stats')).toContainText('累计答对 3 次');
  await expect(page.locator('.result-stats')).toContainText('做出菜品 2 道');
  await expect(page.locator('.answered-item')).toHaveCount(2);
});

test('倒计时同一秒内不重复写入秒数', async ({ page }) => {
  await startQuiz(page);
  const time = page.locator('#stat-time b');
  const writes = await time.evaluate(el => new Promise(resolve => {
    let count = 0;
    const observer = new MutationObserver(records => { count += records.length; });
    observer.observe(el, { childList: true, characterData: true, subtree: true });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      observer.disconnect();
      resolve(count);
    }));
  }));
  expect(writes).toBe(0);
  await page.clock.fastForward(1000);
  await expect(time).toHaveText('59 秒');
});

const FRAME = 'iframe[title="岭南美食合成猜菜"]';
/* 图鉴总数与示例菜谱都取自数据源，菜谱增删后不再需要改用例。 */
const UNLOCKED_IDS = RECIPES.slice(0, 2).map(recipe => recipe.id);

test('猜菜路由内嵌独立页面，隐藏常驻探索栏且不加载三维层', async ({ page }) => {
  const threeRequests = [];
  page.on('request', request => { if (/\/assets\/three-/.test(request.url())) threeRequests.push(request.url()); });
  await page.goto('/#food-quiz');
  await expect(page.locator('body')).toHaveClass(/is-food-quiz/);
  await expect(page.locator(FRAME)).toBeVisible();
  await expect(page.frameLocator(FRAME).locator('h1')).toHaveText('岭南美食合成猜菜');
  await expect(page.locator('#lingnan-hud-root')).toBeHidden();
  await expect(page.locator('.atlas3d-host')).toHaveCount(0);
  expect(threeRequests).toEqual([]);
});

test('无来源猜菜深链没有美食地图死链，返回链接让顶层窗口回到地图', async ({ page }) => {
  await page.goto('/#food-quiz');
  const frame = page.frameLocator(FRAME);
  await expect(frame.locator('a[href*="food-map"]')).toHaveCount(0);
  const back = frame.getByRole('link', { name: /返回地图/ });
  await expect(back).toHaveAttribute('target', '_top');
  await back.click();
  await expect(page).toHaveURL(/#home$/);
  await expect(page.locator('.immersive-home')).toBeVisible();
});

test('图鉴按有效菜品去重，异常分数不作为历史成绩', async ({ page }) => {
  await page.addInitScript(id => {
    localStorage.setItem('lingnan-food-quiz-highscore', '-15');
    localStorage.setItem('lingnan-food-quiz-unlocked', JSON.stringify([id, id, 'old', null]));
  }, RECIPES[0].id);
  await page.goto('/food-quiz.html');
  await page.locator('#btn-gallery-start').click();
  await expect(page.getByText('历史最高分：0', {exact:true})).toBeVisible();
  await expect(page.locator('.gallery .sub')).toContainText(`已解锁 1 / ${RECIPES.length} 道`);
});

test('我的探索显示猜菜成绩与图鉴', async ({ page }) => {
  await page.addInitScript((ids) => {
    localStorage.setItem('lingnan-food-quiz-highscore', '360');
    localStorage.setItem('lingnan-food-quiz-unlocked', JSON.stringify([...ids, ids[0], 'removed-recipe']));
  }, UNLOCKED_IDS);
  await page.goto('/#me');
  const card = page.locator('.regions-folio .field-blank').filter({ hasText: '美食合成猜菜' });
  await expect(card).toContainText('最佳成绩 360 分');
  await expect(card).toContainText('已解锁 ' + UNLOCKED_IDS.length + ' / ' + RECIPES.length + ' 道');
  await expect(card.getByRole('link', { name: /再玩一局/ })).toHaveAttribute('href', '#food-quiz');
});

test('没有猜菜记录时给出空态与开始入口', async ({ page }) => {
  await page.goto('/#me');
  const card = page.locator('.regions-folio .field-blank').filter({ hasText: '美食合成猜菜' });
  await expect(card).toContainText('还没有猜菜记录。');
  await expect(card.getByRole('link', { name: /开始猜菜/ })).toHaveAttribute('href', '#food-quiz');
});
