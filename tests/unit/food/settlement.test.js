import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { RECIPES, RECIPE_MAP, displayNameOf } from '../../../src/food/data/recipes.js';
import { QUIZ_HIGH_KEY, QUIZ_UNLOCKED_KEY, readQuizRecord } from '../../../src/food/quiz/record.js';

const participation = 'lingnan-food-quiz-participated';
const settlement = 'lingnan-food-quiz-settlement';

// 运行真实食桌入口；Node 不加载样式，只需替代页面提供的事件和存储接口。
register('data:text/javascript,' + encodeURIComponent(`
  export function load(url, context, next) {
    return url.endsWith('/food/quiz/style.css') || url.endsWith('/styles/bgm.css')
      ? { format: 'module', source: '', shortCircuit: true }
      : next(url, context);
  }
`));

let instance = 0;
async function openQuiz(hash, records = new Map()) {
  const events = {};
  const exit = {
    addEventListener(type, handler) { events[type] = handler; },
    showModal() { this.returnValue = 'leave'; events.close(); },
  };
  const app = { addEventListener() {}, querySelector: selector => selector === '.exit-dialog' ? exit : { focus() {} } };
  const mask = {
    ...app, remove() {},
    addEventListener(type, listener) { events.next = () => listener({ target: mask }); },
  };
  globalThis.requestAnimationFrame = fn => { events.timer = fn; return 1; };
  globalThis.cancelAnimationFrame = () => { events.timer = null; };
  globalThis.window = {
    frameElement: hash && Object.assign(new EventTarget(), { classList: { contains: () => true }, dataset: { return: hash } }),
    parent: { location: { href: 'https://example.test/#food-quiz' } },
  };
  globalThis.document = {
    getElementById: () => app,
    addEventListener: (type, handler) => { events[type] = handler; },
    createElement: tag => tag === 'a' ? { append() {}, get outerHTML() { return this.href; } } : mask,
    querySelector: () => ({ classList: { remove() {} } }),
    body: { appendChild() {} },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(key) {
        if (app.unreadable === key) throw new Error('读取失败');
        return records.get(key) ?? null;
      },
      setItem(key, value) {
        if (app.unwritable === key) throw new Error('写入失败');
        records.set(key, String(value));
      },
    },
  });
  await import('../../../src/food/quiz/main.js?test=' + ++instance);
  events.DOMContentLoaded();
  app.click = (act, data) => events.click({ target: { id: act, closest: () => ({ dataset: { act, ...data } }) } });
  app.finish = () => events.timer(performance.now() + 61_000);
  app.answer = correct => {
    const name = app.innerHTML.match(/class="dish-name">([^<]+)/)[1];
    const dish = RECIPES.find(recipe => displayNameOf(recipe) === name);
    for (const ingredient of dish.ingredients) {
      const hand = [...app.innerHTML.matchAll(/class="label">([^<]+)/g)].map(m => m[1]);
      app.click('hand', { hand: hand.indexOf(ingredient) });
    }
    if (correct !== undefined) app.click('stove', { region: correct ? dish.region : dish.region === '潮汕' ? '广府' : '潮汕' });
    app.click('submit');
    if (correct) events.next();
    return dish.id;
  };
  return app;
}

for (const [city, dish, question] of [
  ['guangzhou', 'yuefu-xiajiao', /隔着薄薄的饺皮，\s*<br\s*\/?>\s*你能看见哪种颜色的馅？/],
  ['chaoshan', 'chaoshan-guotiao', /看看碗里白色的粿条，\s*<br\s*\/?>\s*它是圆的，还是宽扁的？/],
  ['heyuan', 'hakka-niangdoufu', /看金黄的豆腐块，\s*<br\s*\/?>\s*肉馅藏在哪儿？/],
]) {
  test(city + ' 引入当地菜和灶台，提示只出当地菜，不自动开局', async () => {
    const hash = '#explore/' + city;
    const { innerHTML: html } = await openQuiz(hash);
    assert.match(html, question);
    assert.ok(html.includes('这一桌只上' + RECIPE_MAP[dish].region + '菜。'));
    assert.doesNotMatch(html, /广府、潮汕、客家菜都会上桌/);
    assert.deepEqual([...html.matchAll(/<i>(.*?)<\/i>/g)].map(m => m[1]), RECIPE_MAP[dish].ingredients);
    assert.equal(html.match(/tut-stove on">(.*?)灶台/)[1], RECIPE_MAP[dish].region);
    assert.ok(html.includes(hash));
    assert.doesNotMatch(html, /stat-time/);
  });
}

test('非地区入口和独立页保留通用玩法介绍', async () => {
  for (const hash of ['#culture/chaoshan', '#me', undefined]) {
    const { innerHTML: html } = await openQuiz(hash);
    assert.match(html, /<h1\b[^>]*>\s*岭南美食合成猜菜\s*<\/h1>/);
    assert.match(html, /看点菜单，挑够食材，再选灶台。/);
    assert.match(html, /广府、潮汕、客家菜都会上桌/);
    assert.ok(html.includes(hash || './#home'));
  }
});

test('开局、缺食材或缺灶台都不计参与，首次有效答错即保存，退局后跨地区可再开一局', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const records = new Map();
  const game = await openQuiz('#explore/guangzhou', records);
  game.click('btn-start');
  game.click('submit');
  const dish = RECIPE_MAP[game.answer(undefined)];
  assert.equal(records.size, 0);
  game.click('stove', { region: dish.region === '潮汕' ? '广府' : '潮汕' });
  game.click('submit');
  assert.equal(records.get(participation), '1');
  assert.deepEqual(readQuizRecord(), {
    high: 0, unlocked: 0, total: RECIPES.length, hasAny: true,
    participated: true, completed: false, readError: false,
  });
  game.click('exit');
  const revisit = await openQuiz('#explore/heyuan', records);
  assert.match(revisit.innerHTML, /再开一局/);
});

test('答对后中退只存图鉴，下一局全错或未提交的正常结算不能拼成完成', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const game = await openQuiz();
  game.click('btn-start');
  game.answer(true);
  game.click('exit');
  assert.equal(readQuizRecord().unlocked, 1);
  game.click('btn-start');
  game.answer(false);
  game.finish();
  game.click('restart');
  game.finish();
  assert.equal(readQuizRecord().completed, false);
});

test('已解锁的菜再答对，扣到零分正常结算也能完成，重玩全错不掉章', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const records = new Map([[QUIZ_UNLOCKED_KEY, JSON.stringify(RECIPES.map(r => r.id))]]);
  const game = await openQuiz('#explore/chaoshan', records);
  game.click('btn-start');
  game.answer(true);
  for (let i = 0; i < 4; i++) game.answer(false);
  assert.equal(records.has(settlement), false);
  game.finish();
  assert.equal(readQuizRecord().high, 0);
  assert.equal(readQuizRecord().completed, true);
  game.click('restart');
  game.answer(false);
  game.finish();
  await openQuiz('#explore/guangzhou', records);
  assert.equal(readQuizRecord().completed, true);
});

test('同菜旧图鉴不能抵本局写失败，两局各存一项也不能完成', async () => {
  const records = new Map([[QUIZ_UNLOCKED_KEY, JSON.stringify(RECIPES.map(r => r.id))]]);
  const game = await openQuiz(undefined, records);
  game.unwritable = QUIZ_UNLOCKED_KEY;
  game.click('btn-start');
  game.answer(true);
  game.finish();
  assert.equal(records.has(settlement), false);
  game.unwritable = settlement;
  game.click('restart');
  game.answer(true);
  game.finish();
  assert.equal(readQuizRecord().high, 100);
  assert.equal(readQuizRecord().completed, false);
});

test('合格结算必须匹配本局保存的菜；读取失败可重试，不覆盖历史完成', async () => {
  const records = new Map();
  const game = await openQuiz(undefined, records);
  game.click('btn-start');
  const dish = game.answer(true);
  game.finish();
  assert.equal(readQuizRecord().completed, true);
  game.unreadable = QUIZ_UNLOCKED_KEY;
  assert.equal(readQuizRecord().readError, true);
  assert.equal(readQuizRecord().completed, false);
  game.click('restart');
  game.answer(true);
  game.finish();
  game.unreadable = null;
  assert.equal(readQuizRecord().completed, true);
  records.set(QUIZ_UNLOCKED_KEY, JSON.stringify([RECIPES.find(r => r.id !== dish).id]));
  assert.equal(readQuizRecord().completed, false);
});

test('旧成绩与去重图鉴只能证明参与；损坏记录不吞掉已读成绩', async () => {
  const id = RECIPES[0].id;
  const records = new Map([[QUIZ_HIGH_KEY, '360'], [QUIZ_UNLOCKED_KEY, JSON.stringify([id, id, 'old', null])]]);
  await openQuiz(undefined, records);
  assert.deepEqual(readQuizRecord(), {
    high: 360, unlocked: 1, total: RECIPES.length, hasAny: true,
    participated: true, completed: false, readError: false,
  });
  records.set(QUIZ_UNLOCKED_KEY, '{');
  assert.equal(readQuizRecord().readError, true);
  assert.equal(readQuizRecord().high, 360);
});

test('食桌写入失败时本局成绩仍可见，图鉴和新纪录以已保存的数据为准', async () => {
  const game = await openQuiz();
  game.unwritable = QUIZ_UNLOCKED_KEY;
  game.click('btn-start');
  game.answer(true);
  game.unwritable = QUIZ_HIGH_KEY;
  game.finish();
  assert.match(game.innerHTML, /本局记录未完整保存/);
  assert.doesNotMatch(game.innerHTML, /新纪录/);
  assert.equal(readQuizRecord().high, 0);
  game.click('gallery');
  assert.match(game.innerHTML, /已解锁 <b>0<\/b>/);
  assert.equal(readQuizRecord().completed, false);
});
