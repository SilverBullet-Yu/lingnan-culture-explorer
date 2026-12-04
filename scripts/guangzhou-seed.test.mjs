import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const seedUrl = new URL('../public/assets/seed-data.json', import.meta.url);
const checkUrl = new URL('./check-seed-refs.mjs', import.meta.url);
const seedText = readFileSync(seedUrl, 'utf8');
const seed = JSON.parse(seedText);
const guangzhou = (data) => data.routes.find((route) => route.region_ids.includes('region-gz'));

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

function shorterGuangzhou() {
  const data = structuredClone(seed);
  const route = guangzhou(data);
  const removed = route.scene_ids.pop();
  const phrase = data.scenes.find((scene) => scene.id === removed).phrase_id;
  data.scenes = data.scenes.filter((scene) => scene.id !== removed);
  data.phrases = data.phrases.filter((entry) => entry.id !== phrase);
  data.tasks = data.tasks.filter((task) => task.scene_id !== removed);
  data.qa = data.qa.filter((entry) => entry.scene_id !== removed);
  return data;
}

test('广州种子退役独立雨天课，保留图文两站和原任务 ID', () => {
  assert.doesNotMatch(seedText, /scene-gz-qilou|route-arcade-market|phrase-yue-09|task-gz-1|qa-gz-qilou|有瓦遮头|柱廊下的雨天|骑楼与市井/);
  const route = guangzhou(seed);
  assert.equal(route.id, 'route-gz-city-life');
  assert.equal(route.name, '西关生活手记');
  assert.equal(route.theme_key, 'food');
  assert.equal(route.cover_image, 'assets/gz-teahouse.webp');
  assert.match(route.description, /两站.*(?:2 题|两道)/);
  assert.match(route.completion_rule, /两站.*(?:2 题|两道)/);
  assert.deepEqual(route.scene_ids, ['scene-gz-xiguan', 'scene-gz-street']);
  assert.deepEqual(
    seed.tasks.filter((task) => task.route_id === route.id).map((task) => [task.id, task.scene_id]),
    [['task-gz-2', 'scene-gz-xiguan'], ['task-gz-3', 'scene-gz-street']],
  );
  assert.match(seed.scenes.find((s) => s.id === 'scene-gz-street').narrative.story, /恩宁路.*骑楼/);
});

test('种子校验允许非空且每站有一题的较短路线', () => {
  const result = checkSeed(shorterGuangzhou());
  assert.equal(result.status, 0, result.stderr);
});

test('种子校验拒绝没有场景的路线', () => {
  const data = structuredClone(seed);
  guangzhou(data).scene_ids = [];
  const result = checkSeed(data);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /scene_ids 为空或缺失/);
});

test('种子校验要求任务数等于路线的场景数', () => {
  const data = shorterGuangzhou();
  const route = guangzhou(data);
  const removed = data.tasks.find((task) => task.route_id === route.id);
  data.tasks = data.tasks.filter((task) => task.id !== removed.id);
  const result = checkSeed(data);
  assert.equal(result.status, 1);
  assert.match(result.stderr, new RegExp('应有 ' + route.scene_ids.length + ' 道任务，实际 ' + (route.scene_ids.length - 1) + ' 道'));
});

test('任务总数相等时也不能出现一站两题、另一站无题', () => {
  const data = structuredClone(seed);
  const route = guangzhou(data);
  const [first, second] = route.scene_ids;
  data.tasks.find((task) => task.scene_id === second).scene_id = first;
  const result = checkSeed(data);
  assert.equal(result.status, 1);
  assert.match(result.stderr, new RegExp(first + '" 应有且仅有 1 个任务，实际 2 个'));
  assert.match(result.stderr, new RegExp(second + '" 应有且仅有 1 个任务，实际 0 个'));
});
