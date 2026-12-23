import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import seed from '../../../public/assets/seed-data.json' with { type: 'json' };

// 运行实际选项提交和反馈渲染；Node 不挂载样式和常驻导航栏。
register('data:text/javascript,' + encodeURIComponent(`
  export function load(url, context, next) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    if (url.endsWith('/pages/hud.js')) return { format: 'module', source: 'export function syncHud() {}', shortCircuit: true };
    return next(url, context);
  }
`));
const records = new Map(), blocked = new Set();
let rejectWrite;
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem(key) {
    if (blocked.has(key)) throw new Error('拒读');
    return records.get(key) ?? null;
  },
  setItem(key, value) {
    if (rejectWrite === key) throw new Error('拒写');
    records.set(key, value);
  },
  removeItem(key) { records.delete(key); },
} });
globalThis.document = { addEventListener() {}, querySelector() { return null; } };
globalThis.location = { hash: '#home' };
globalThis.history = { state: null };
globalThis.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
const store = await import('../../../src/store.js');
const { state, reloadState, saveRouteTask } = store;
const { taskResultHtml } = await import('../../../src/pages/scene.js');
const { bindBuildingPage } = await import('../../../src/pages/guangzhou-architecture.js');
const stepsKey = 'lingnan-scene-steps', resultsKey = 'lingnan-task-results';
const first = seed.scenes[0], task = seed.tasks[0];
const saved = key => JSON.parse(records.get(key) ?? '{}');
beforeEach(() => {
  records.clear();
  blocked.clear();
  rejectWrite = null;
  state.data = seed;
  reloadState();
});

for (const scene of seed.scenes) {
  test(scene.title + '：仅一道文化任务，首次提交同步记录本站进度', () => {
    const questions = seed.tasks.filter(t => t.scene_id === scene.id);
    assert.equal(questions.length, 1);
    assert.ok(!Object.keys(scene).some(key => key.startsWith('understanding_')));
    const [question] = questions;
    assert.equal(saveRouteTask(question, question.answer), true);
    assert.equal(saved(resultsKey)[question.id].answer, question.answer);
    assert.equal(store.isDone(scene.id), true);
    assert.equal(records.has(stepsKey), false);
    reloadState();
    assert.equal(store.isDone(scene.id), true);
    assert.equal(state.results[question.id].attempts, 1);
    assert.deepEqual(state.routeDone, {});
  });
}

for (const [i, question] of seed.tasks.entries()) {
  test(question.id + '：应用题反馈按原下标对应，旧题不套用新线索', () => {
    const wrong = question.options.map((_, i) => i).filter(i => i !== question.answer);
    const clues = [[/肩膀|脸谱/, /袖口/], [/先后|前后/, /鼓点|快慢/], [/展品|展柜/, /录像|影片/]][i];
    const html = (answer, attempts) => taskResultHtml(question, { version: question.version, answer, attempts });
    const hints = wrong.map(answer => {
      const result = html(answer, 1);
      assert.ok(!result.includes(question.options[question.answer]));
      assert.ok(!result.includes(question.explanation));
      return result.split('提示：').at(-1);
    });
    assert.notEqual(hints[0], hints[1]);
    hints.forEach((hint, index) => assert.match(hint, clues[index]));
    assert.ok(html(wrong[1], 2).includes(question.explanation));
    assert.match(html(question.answer, 3), /回答正确/);
    assert.match(taskResultHtml(question, { answer: 0 }), /上次作答/);
    assert.match(taskResultHtml(question, { version: 99, answer: 0 }), /请重新作答/);
  });
}

function buildingQuiz(id) {
  const submit = {}, message = {}, choice = { dataset: {} };
  const quiz = {
    dataset: { quizId: id }, querySelectorAll: () => [],
    querySelector: selector => ({ '[data-gz-quiz-submit]': submit, '[data-gz-quiz-status]': message, '[data-gz-opt].selected': choice })[selector],
  };
  const bench = { querySelector: selector => ({ '.station-art': {}, '.gz-drawing': {} })[selector] };
  const nodes = { '[data-gz-bench]': bench, '#gz-quiz': quiz, '[data-observed]': { dataset: { observed: id } }, '[data-gz-figures]': { querySelectorAll: () => [] } };
  bindBuildingPage({ dataset: {}, querySelector: selector => nodes[selector] ?? {} });
  return answer => { choice.dataset.gzOpt = String(answer); submit.onclick(); return message.textContent; };
}
for (const [id, wrong, correct, clues] of [
  ['arcade-typical', [0, 2], 1, [/楼板|头顶/, /关门|没开门/]],
  ['chen-clan-entrance-hall', [0, 1], 2, [/横走|横向/, /台阶下|下缘/]],
]) test(id + '：按所选路径提示，拒写不消耗首次提示，不存错答', () => {
  const judge = buildingQuiz(id);
  rejectWrite = 'lingnan-architecture-observation:route-gz-architecture:' + id;
  judge(correct);
  const hints = [judge(wrong[0]), buildingQuiz(id)(wrong[1])];
  hints.forEach((hint, index) => { assert.match(hint, /再想想/); assert.match(hint, clues[index]); });
  assert.notEqual(...hints);
  assert.match(judge(wrong[1]), /参考结论/);
  assert.equal(records.size, 0);
});

for (const key of [resultsKey, 'lingnan-progress']) {
  test(key + ' 拒写时不计进度与次数，刷新重试仍是首次提示', () => {
    rejectWrite = key;
    assert.equal(saveRouteTask(task, 0), false);
    assert.deepEqual(state.results, {});
    assert.equal(store.isDone(first.id), false);
    assert.deepEqual(saved(resultsKey), {});
    assert.deepEqual(saved('lingnan-progress'), {});
    reloadState();
    rejectWrite = null;
    assert.equal(saveRouteTask(task, 0), true);
    assert.match(taskResultHtml(task, state.results[task.id]), /第 1 次/);
    assert.equal(saved(resultsKey)[task.id].attempts, 1);
    assert.equal(store.isDone(first.id), true);
    assert.equal(records.has(stepsKey), false);
  });
}

test('任务订正后再犯错仍先提示；拒写后原记录及解释时机不变', () => {
  saveRouteTask(task, task.answer);
  saveRouteTask(task, 0);
  const previous = records.get(resultsKey);
  rejectWrite = resultsKey;
  assert.equal(saveRouteTask(task, 1), false);
  assert.equal(records.get(resultsKey), previous);
  reloadState();
  assert.match(taskResultHtml(task, state.results[task.id]), /第 1 次/);
  rejectWrite = null;
  saveRouteTask(task, 1);
  assert.ok(taskResultHtml(task, state.results[task.id]).includes(task.explanation));
  assert.equal(saved(resultsKey)[task.id].attempts, 3);
});

test('旧题重答从本版首次开始；末题成果拒写回滚，错答交齐仍满足原门槛', () => {
  const previous = Object.fromEntries(seed.tasks.map(t => [t.id, { answer: 0, attempts: 4 }]));
  const progress = Object.fromEntries(seed.scenes.slice(1).map(s => [s.id, true]));
  records.set('lingnan-progress', JSON.stringify(progress));
  records.set(resultsKey, JSON.stringify(previous));
  reloadState();
  rejectWrite = 'lingnan-route-completed';
  assert.equal(saveRouteTask(task, 0), false);
  assert.deepEqual(saved(resultsKey), previous);
  assert.deepEqual(state.results, previous);
  assert.deepEqual(saved('lingnan-progress'), progress);
  assert.deepEqual(state.progress, progress);
  assert.deepEqual(state.routeDone, {});
  rejectWrite = null;
  assert.equal(saveRouteTask(task, 0), true);
  assert.equal(state.results[task.id].attempts, 1);
  assert.equal(store.isDone(first.id), true);
  assert.ok(state.routeDone[task.route_id]);
});

test('读取错误按字段隔离：拒读、非法 JSON 和容器类型错误会标记，成功重读或缺键清除', () => {
  assert.equal(typeof store.storeReadFailed, 'function');
  const { storeReadFailed } = store;
  assert.equal(storeReadFailed('progress', 'sceneSteps', 'results', 'routeDone', 'notes'), false);
  records.set('lingnan-progress', '[]');
  records.set(stepsKey, 'null');
  records.set(resultsKey, '{');
  blocked.add('lingnan-route-completed');
  records.set('lingnan-favorites', '{}');
  reloadState();
  for (const field of ['progress', 'sceneSteps', 'results', 'routeDone', 'favorites']) assert.equal(storeReadFailed(field), true, field);
  assert.equal(storeReadFailed('notes'), false);
  assert.equal(storeReadFailed('notes', 'results'), true);
  records.set(resultsKey, JSON.stringify({ [task.id]: { answer: 0 } }));
  blocked.clear();
  records.delete(stepsKey);
  reloadState();
  assert.equal(storeReadFailed('results', 'routeDone', 'sceneSteps'), false);
  assert.equal(storeReadFailed('progress'), true);
  assert.equal(state.results[task.id].answer, 0);
});

test('建筑分站读取失败单独查询，不污染英歌共用进度；缺键是空档', () => {
  assert.equal(typeof store.storeReadFailed, 'function');
  const key = 'lingnan-architecture-observation:route-gz-architecture:arcade-typical';
  blocked.add(key);
  reloadState();
  assert.equal(store.storeReadFailed('observations'), true);
  assert.equal(store.storeReadFailed('progress'), false);
  blocked.clear();
  reloadState();
  assert.equal(store.storeReadFailed('observations'), false);
});

for(const [key,write] of [
  [resultsKey,()=>saveRouteTask(task,0)],
  ['lingnan-progress',()=>saveRouteTask(task,0)],
  [stepsKey,()=>store.save('sceneSteps')],
  ['lingnan-notes',()=>store.saveNote(first.id,'新笔记')],
  ['lingnan-notes',()=>store.saveArchitectureCompare('新小结',true)],
  ['lingnan-architecture-observation:route-gz-architecture:arcade-typical',()=>store.saveObservation('route-gz-architecture:arcade-typical')],
  ['lingnan-route-completed',()=>store.saveArchitectureCompare('新小结',true)],
]) test(key+'：读取异常不能用空档覆盖原值 '+write.name+' '+String(write),()=>{
  records.set(key,'{');
  reloadState();
  assert.equal(write(),false);
  assert.equal(records.get(key),'{');
});
