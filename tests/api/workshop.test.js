/* 工坊接口测试：用内存库启动 createApiServer()，覆盖会话 cookie、工序推进、冲突与非法请求。
   断言的是前端真实调用的契约，改接口时需同步本文件。 */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createApiServer } from '../../backend/server.js';

const server = createApiServer({ workshopDb: ':memory:' });
let baseUrl;

before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
});

const cookieOf = (response) => String(response.headers.get('set-cookie') || '').split(';')[0];
const readWorkshop = async () => {
  const response = await fetch(baseUrl + '/api/workshop');
  return { response, cookie: cookieOf(response), state: await response.json() };
};
const postWorkshop = (cookie, payload, headers = {}) => fetch(baseUrl + '/api/workshop', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...headers },
  body: typeof payload === 'string' ? payload : JSON.stringify(payload),
});

test('GET /api/workshop 新建会话并返回一块坯布', async () => {
  const { response, cookie, state } = await readWorkshop();
  assert.equal(response.status, 200);
  assert.match(cookie, /^duntou_cloth=[0-9a-f]{48}$/);
  assert.equal(state.revision, 0);
  assert.deepEqual(state.rows, []);
  assert.equal(state.color, state.settings.undyedColor);
  assert.equal(state.settings.rowCount, 12);
});

test('带同一 cookie 才能把布继续织下去', async () => {
  const { cookie, state } = await readWorkshop();
  const response = await postWorkshop(cookie, { revision: state.revision, action: 'weave', yarn: 'indigo' });
  assert.equal(response.status, 200);
  const woven = await response.json();
  assert.deepEqual(woven.rows, ['indigo']);
  assert.equal(woven.revision, 1);

  const other = await readWorkshop();
  assert.deepEqual(other.state.rows, [], '没有 cookie 的访问不应看到别人的布');
});

test('revision 过期返回 409 并带回当前快照', async () => {
  const { cookie, state } = await readWorkshop();
  await postWorkshop(cookie, { revision: state.revision, action: 'weave', yarn: 'cotton' });
  const response = await postWorkshop(cookie, { revision: state.revision, action: 'weave', yarn: 'cotton' });
  assert.equal(response.status, 409);
  const payload = await response.json();
  assert.match(payload.error, /其他页面更新/);
  assert.equal(payload.state.revision, 1);
  assert.deepEqual(payload.state.rows, ['cotton']);
});

test('不符合工序的请求返回 409', async () => {
  const { cookie, state } = await readWorkshop();
  const response = await postWorkshop(cookie, { revision: state.revision, action: 'hang' });
  assert.equal(response.status, 409);
  assert.match((await response.json()).error, /这一步还不能进行/);
});

test('非 JSON 请求体与超大请求体都被拒绝', async () => {
  const { cookie, state } = await readWorkshop();
  const wrongType = await fetch(baseUrl + '/api/workshop', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain', Cookie: cookie },
    body: JSON.stringify({ revision: state.revision, action: 'weave' }),
  });
  assert.equal(wrongType.status, 400);
  const tooLarge = await postWorkshop(cookie, 'x'.repeat(9000));
  assert.equal(tooLarge.status, 400);
});

test('工坊严格匹配 JSON 媒体类型，允许字符集参数', async () => {
  const { cookie } = await readWorkshop();
  const body = { revision: 0, action: 'weave', yarn: 'cotton' };
  const wrong = await postWorkshop(cookie, body, { 'Content-Type': 'application/jsonlines' });
  assert.equal(wrong.status, 400);
  const valid = await postWorkshop(cookie, body, { 'Content-Type': 'application/json; charset=utf-8' });
  assert.equal(valid.status, 200);
});

test('工坊读库失败返回统一错误，不中断种子服务', async (t) => {
  const { WorkshopStore } = await import('../../backend/workshop/store.js');
  t.mock.method(WorkshopStore.prototype, 'read', () => { throw new Error('模拟读库失败'); });
  t.mock.method(console, 'error', () => {});
  // 直接触发同步请求处理器，未捕获的数据库异常会让断言失败而不是挂起连接。
  let status, payload;
  server.emit('request', { method: 'GET', url: '/api/workshop', headers: {} }, {
    writeHead(code) { status = code; },
    end(body) { payload = JSON.parse(body); },
  });
  assert.equal(status, 500);
  assert.deepEqual(payload, { error: '工坊暂不可用，请稍后重试。' });
  assert.equal((await fetch(baseUrl + '/api/seed-data')).status, 200);
});

test('没有会话 cookie 时拒绝写入', async () => {
  const response = await postWorkshop(null, { revision: 0, action: 'weave', yarn: 'cotton' });
  assert.equal(response.status, 400);
});

test('工坊接口只接受 GET 与 POST', async () => {
  const response = await fetch(baseUrl + '/api/workshop', { method: 'DELETE' });
  assert.equal(response.status, 405);
  assert.match(response.headers.get('allow') || '', /GET, POST/);
});
