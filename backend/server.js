/* 主站接口：
   - GET  /api/seed-data   只读种子数据（直接返回 public/assets/seed-data.json 原文）
   - POST /api/learning-ai 文化向导及学习点评
   - GET  /api/workshop    墩头蓝工坊：按会话 cookie 读取/新建一块布
   - POST /api/workshop    推进一步工序（织/浸/晾/纹样），revision 不符回 409
   其余路径返回 JSON 404；方法不符返回 405 并带 Allow。
   前端只经这些接口取数，不直连数据库。
   环境变量：BACKEND_PORT（默认 3001）、BACKEND_HOST（默认 127.0.0.1）、WORKSHOP_DB（默认 backend/.data/workshop.sqlite3）。 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { InvalidRequest, StateConflict } from './workshop/state.js';
import { WorkshopStore } from './workshop/store.js';
import { createLearningAI } from './learning-ai.js';

const seedUrl = new URL('../public/assets/seed-data.json', import.meta.url);
const defaultWorkshopDb = new URL('./.data/workshop.sqlite3', import.meta.url);
const SEED_PATH = '/api/seed-data';
const WORKSHOP_PATH = '/api/workshop';
const SESSION_COOKIE = 'duntou_cloth';
const SESSION_PATTERN = /^[0-9a-f]{48}$/;
const WORKSHOP_BODY_LIMIT = 8192;

function sendJson(response, statusCode, payload, extraHeaders = {}) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  response.end(JSON.stringify(payload));
}

/* 会话 cookie 只认 48 位十六进制，其他一律当作没有会话 */
function readSession(header) {
  for (const part of String(header || '').split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name !== SESSION_COOKIE) continue;
    const value = rest.join('=');
    return SESSION_PATTERN.test(value) ? value : null;
  }
  return null;
}

function sessionCookie(session) {
  return `${SESSION_COOKIE}=${session}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`;
}

/* 读取 JSON 请求体：只接受 application/json，先看 Content-Length，流式读取时同样兜底限额 */
function readJsonBody(request, limit) {
  return new Promise((resolveBody, rejectBody) => {
    const mediaType = String(request.headers['content-type'] || '').split(';', 1)[0].trim().toLowerCase();
    if (mediaType !== 'application/json') {
      request.resume();
      rejectBody(new InvalidRequest('unsupported content type'));
      return;
    }
    const declared = Number(request.headers['content-length']);
    if (!Number.isInteger(declared) || declared <= 0 || declared > limit) {
      request.resume();
      rejectBody(new InvalidRequest('invalid content length'));
      return;
    }
    const chunks = [];
    let size = 0;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        request.resume();
        rejectBody(new InvalidRequest('body too large'));
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (!size) {
        rejectBody(new InvalidRequest('empty body'));
        return;
      }
      try {
        resolveBody(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        rejectBody(new InvalidRequest('invalid json'));
      }
    });
    request.on('error', rejectBody);
  });
}

async function handleSeedData(response, seedPath) {
  try {
    const body = await readFile(seedPath, 'utf8');
    JSON.parse(body);
    response.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    response.end(body);
  } catch {
    sendJson(response, 500, { error: 'Unable to read seed data' });
  }
}

function handleWorkshopRead(request, response, getStore) {
  const session = readSession(request.headers.cookie);
  const summary = request.headers['x-workshop-view'] === 'summary';
  const result = getStore().read(session, !summary);
  const headers = result.session !== session ? { 'Set-Cookie': sessionCookie(result.session) } : {};
  sendJson(response, 200, result.state, headers);
}

async function handleWorkshop(request, response, getStore) {
  try {
    if (request.method === 'GET') {
      handleWorkshopRead(request, response, getStore);
      return;
    }
    const payload = await readJsonBody(request, WORKSHOP_BODY_LIMIT);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new InvalidRequest('invalid payload');
    }
    const state = getStore().change(readSession(request.headers.cookie), payload);
    sendJson(response, 200, state);
  } catch (error) {
    if (error instanceof StateConflict) {
      sendJson(response, 409, { error: error.message, state: error.snapshot });
      return;
    }
    if (error instanceof InvalidRequest) {
      sendJson(response, 400, { error: '操作数据无效，请刷新后重试。' });
      return;
    }
    console.error('[workshop] 处理失败：', error);
    sendJson(response, 500, { error: '工坊暂不可用，请稍后重试。' });
  }
}

export function createApiServer(options = {}) {
  const seedPath = options.seedPath || seedUrl;
  const learn = createLearningAI(seedPath);
  const workshopDb = options.workshopDb || process.env.WORKSHOP_DB || fileURLToPath(defaultWorkshopDb);
  let store = null;
  const getStore = () => {
    if (!store) store = new WorkshopStore(workshopDb);
    return store;
  };

  const server = createServer((request, response) => {
    const pathname = new URL(request.url || '/', 'http://127.0.0.1').pathname;
    if (pathname === '/api/learning-ai') {
      const send = (code, body) => sendJson(response, code, body);
      if (request.method !== 'POST') return sendJson(response, 405, { error: '请使用 POST。' }, { Allow: 'POST' });
      if (request.headers['sec-fetch-site'] === 'cross-site') return send(403, { error: '不接受跨站请求。' });
      readJsonBody(request, 16384).then(
        payload => learn(payload, response, send),
        () => send(400, { error: '无法读取本次输入。' }),
      );
      return;
    }
    if (pathname === SEED_PATH) {
      if (request.method !== 'GET') {
        sendJson(response, 405, { error: 'Method not allowed' }, { Allow: 'GET' });
        return;
      }
      handleSeedData(response, seedPath);
      return;
    }
    if (pathname === WORKSHOP_PATH) {
      if (request.method === 'GET' || request.method === 'POST') {
        handleWorkshop(request, response, getStore);
        return;
      }
      sendJson(response, 405, { error: 'Method not allowed' }, { Allow: 'GET, POST' });
      return;
    }
    sendJson(response, 404, { error: 'Not found' });
  });

  server.on('close', () => {
    if (store) {
      store.close();
      store = null;
    }
  });
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const port = Number(process.env.BACKEND_PORT || 3001);
  const host = process.env.BACKEND_HOST || '127.0.0.1';
  const server = createApiServer();
  server.listen(port, host, () => {
    console.log('API listening at http://' + host + ':' + port + ' （种子数据 ' + SEED_PATH + '，工坊 ' + WORKSHOP_PATH + '）');
  });
}
