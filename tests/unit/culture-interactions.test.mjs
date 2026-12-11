/* 文化圈互动模块归属的单元测试：验证数据契约与主题筛选，不启动浏览器。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { interactionsFor } from '../../src/pages/culture-interactions.js';

const CULTURES = ['guangfu', 'chaoshan', 'kejia'];
const ids = list => list.map(item => item.id);

test('猜菜覆盖广府、潮汕、客家三个饮食文化圈', () => {
  for (const key of CULTURES) {
    const food = interactionsFor(key, 'food');
    assert.deepEqual(ids(food), ['food-quiz'], key + ' 的地方饮食主题应只有猜菜');
    assert.equal(food[0].href, '#food-quiz');
    assert.match(food[0].kicker, /灶台/);
  }
});

test('工坊只归客家非遗技艺主题，不进入其他文化圈', () => {
  assert.deepEqual(ids(interactionsFor('kejia', 'craft')), ['workshop']);
  assert.equal(interactionsFor('kejia', 'craft')[0].href, '#workshop');
  for (const key of ['guangfu', 'chaoshan']) {
    assert.deepEqual(interactionsFor(key, 'craft'), [], key + ' 不应出现工坊');
  }
});

test('全部主题返回该文化圈全部互动模块，顺序稳定', () => {
  assert.deepEqual(ids(interactionsFor('guangfu', 'all')), ['food-quiz']);
  assert.deepEqual(ids(interactionsFor('chaoshan', 'all')), ['food-quiz']);
  assert.deepEqual(ids(interactionsFor('kejia', 'all')), ['food-quiz', 'workshop']);
});

test('未归属主题、未知文化圈与空主题按契约返回', () => {
  assert.deepEqual(interactionsFor('guangfu', 'nature'), []);
  assert.deepEqual(interactionsFor('chaoshan', 'folk'), []);
  assert.deepEqual(interactionsFor('kejia', 'history'), []);
  assert.deepEqual(interactionsFor('unknown', 'all'), []);
  assert.deepEqual(ids(interactionsFor('kejia', '')), ['food-quiz', 'workshop']);
  assert.deepEqual(ids(interactionsFor('kejia', undefined)), ['food-quiz', 'workshop']);
});

test('条目字段完整，链接只指向已接入的两个互动模块', () => {
  const all = CULTURES.flatMap(key => interactionsFor(key, 'all'));
  assert.equal(all.filter(item => item.id === 'food-quiz').length, 3);
  assert.equal(all.filter(item => item.id === 'workshop').length, 1);
  for (const item of all) {
    assert.ok(['food', 'craft'].includes(item.topic), item.id + ' 的主题不在归属范围');
    assert.ok(['#food-quiz', '#workshop'].includes(item.href), item.id + ' 指向未接入的路由');
    for (const field of ['kicker', 'title', 'desc', 'label']) {
      assert.ok(item[field] && String(item[field]).trim(), item.id + ' 缺少 ' + field);
    }
  }
});

test('返回新数组，调用方增删不会污染后续渲染', () => {
  const first = interactionsFor('kejia', 'all');
  first.push({ id: 'injected' });
  assert.deepEqual(ids(interactionsFor('kejia', 'all')), ['food-quiz', 'workshop']);
  assert.equal(interactionsFor('kejia', 'all').length, 2);
});
