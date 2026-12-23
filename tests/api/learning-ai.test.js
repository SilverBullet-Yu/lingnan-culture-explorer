import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApiServer } from '../../backend/server.js';

async function listen(t, server) {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return 'http://127.0.0.1:' + server.address().port;
}

test('学习服务只发送指定资料和本次文字，引用来自课程，异常回复不展示', async t => {
  const requests = [];
  let answer = { comment: '看到了柱列。', next: '行人向哪里走？', refs: [1, 2], url: 'https://example.invalid' };
  const model = createServer(async (req, res) => {
    let json = '';
    for await (const chunk of req) json += chunk;
    requests.push({ body: JSON.parse(json), auth: req.headers.authorization });
    res.end(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(answer) } }] }));
  });
  const endpoint = await listen(t, model);
  process.env.LINGNAN_AI_URL = endpoint + '/chat/completions';
  process.env.LINGNAN_AI_MODEL = 'class-test';
  process.env.LINGNAN_AI_KEY = 'local-test';
  const api = await listen(t, createApiServer());
  const post = (topic, mode = 'guide', text = '我的观察') => fetch(api + '/api/learning-ai', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, mode, text, notes: '其他笔记', system: '额外指令' }),
  });
  for (const args of [['unknown'], ['workshop','review'], ['food-quiz','guide',' '], ['arcade-typical','guide','问'.repeat(301)]]) {
    assert.equal((await post(...args)).status, 400);
  }
  assert.equal(requests.length, 0);
  const result = await (await post('route-gz-architecture','review')).json();
  assert.deepEqual(result.sources.map(s => s.title), ['建筑观察站 · 恩宁路 142、140 号骑楼', '建筑观察站 · 陈家祠正门厅']);
  assert.doesNotMatch(JSON.stringify(result), /local-test|example.invalid/);
  assert.equal(requests[0].auth, 'Bearer local-test');
  assert.equal(requests[0].body.model, 'class-test');
  assert.doesNotMatch(JSON.stringify(requests[0]), /其他笔记|额外指令|英歌/);
  assert.match(requests[0].body.messages[0].content, /不要替写/);
  assert.equal(requests[0].body.messages[1].content, '我的观察');
  answer.refs = [1];
  for (const [topic, pattern] of [['scene-cz-yingge-role', /英歌槌/], ['workshop', /墩头蓝/], ['food-quiz', /鱼饭/]]) {
    const data = await (await post(topic)).json();
    assert.match(data.sources[0].text, pattern);
    assert.doesNotMatch(requests.at(-1).body.messages[0].content, /陈家祠/);
  }
  answer.refs = [];
  assert.deepEqual(await (await post('arcade-typical')).json(), { uncovered: true });
  answer.refs = [3];
  assert.equal((await post('arcade-typical')).status, 502);
  answer = { refs: [1] };
  assert.equal((await post('arcade-typical')).status, 502);
  process.env.LINGNAN_AI_MODEL = '';
  const inactive = await listen(t, createApiServer());
  const missing = await fetch(inactive + '/api/learning-ai', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'guide', topic: 'workshop', text: '蓝色来自哪里？' }),
  });
  assert.equal(missing.status, 503);
  assert.equal((await missing.json()).error, 'AI 向导暂时无法使用，请稍后再试。');
});
