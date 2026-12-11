import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const seedUrl = new URL('../../public/assets/seed-data.json', import.meta.url);
const checkUrl = new URL('../../scripts/check-seed-refs.mjs', import.meta.url);
const seedText = readFileSync(seedUrl, 'utf8');
const seed = JSON.parse(seedText);
const firstRoute = (data) => data.routes[0];

// 只在子进程替换 seed 的读入内容，执行真实 CLI，不写源数据或其他夹具文件。
function checkSeed(data) {
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval',     `import fs from 'node:fs';
     import { syncBuiltinESMExports } from 'node:module';
     const read = fs.readFileSync;
     const input = read(0, 'utf8');
     fs.readFileSync = (path, ...args) => path === process.argv[1] ? input : read(path, ...args);
     syncBuiltinESMExports();
     await import(process.argv[2]);`,
    fileURLToPath(seedUrl),
    checkUrl.href,
  ], { input: JSON.stringify(data), encoding: 'utf8' });
  assert.ifError(result.error);
  return result;
}

function shorterRoute() {
  const data = structuredClone(seed);
  const route = firstRoute(data);
  const removed = route.scene_ids.pop();
  route.stops = route.stops.filter(stop => stop.id !== removed);
  const phrase = data.scenes.find((scene) => scene.id === removed).phrase_id;
  data.scenes = data.scenes.filter((scene) => scene.id !== removed);
  data.phrases = data.phrases.filter((entry) => entry.id !== phrase);
  data.tasks = data.tasks.filter((task) => task.scene_id !== removed);
  data.qa = data.qa.filter((entry) => entry.scene_id !== removed);
  return data;
}

test('广州旧图文路线不在正式种子，恩宁路保留为选读', () => {
  assert.doesNotMatch(seedText, /scene-gz-(?:qilou|xiguan|street)|route-(?:arcade-market|gz-city-life)|phrase-yue-(?:09|10|11)|task-gz-[123]/);
  assert.equal(seed.routes.some(route => route.region_ids.includes('region-gz')), false);
  assert.deepEqual(seed.routes.map(route => route.id), ['route-yingge-before']);
  assert.equal(seed.architecture_reading.cover_image, 'assets/gz-arcade.png');
  assert.match(seed.architecture_reading.story, /恩宁路.*骑楼/);
  assert.match(seed.architecture_reading.source_note, /人民网/);
});

test('种子校验拒绝缺少正文的恩宁路选读', () => {
  const data = structuredClone(seed);
  delete data.architecture_reading.story;
  const result = checkSeed(data);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /architecture_reading.story/);
});

test('种子校验允许非空且每站有一题的较短路线', () => {
  const result = checkSeed(shorterRoute());
  assert.equal(result.status, 0, result.stderr);
});

test('种子校验拒绝没有场景的路线', () => {
  const data = structuredClone(seed);
  firstRoute(data).scene_ids = [];
  const result = checkSeed(data);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /scene_ids 为空或缺失/);
});

test('种子校验要求任务数等于路线的场景数', () => {
  const data = shorterRoute();
  const route = firstRoute(data);
  const removed = data.tasks.find((task) => task.route_id === route.id);
  data.tasks = data.tasks.filter((task) => task.id !== removed.id);
  const result = checkSeed(data);
  assert.equal(result.status, 1);
  assert.match(result.stderr, new RegExp('应有 ' + route.scene_ids.length + ' 道任务，实际 ' + (route.scene_ids.length - 1) + ' 道'));
});

test('任务总数相等时也不能出现一站两题、另一站无题', () => {
  const data = structuredClone(seed);
  const route = firstRoute(data);
  const [first, second] = route.scene_ids;
  data.tasks.find((task) => task.scene_id === second).scene_id = first;
  const result = checkSeed(data);
  assert.equal(result.status, 1);
  assert.match(result.stderr, new RegExp(first + '" 应有且仅有 1 个任务，实际 2 个'));
  assert.match(result.stderr, new RegExp(second + '" 应有且仅有 1 个任务，实际 0 个'));
});
