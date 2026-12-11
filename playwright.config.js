/* Playwright E2E 配置（配置与启动说明见 README「快速开始」）。
   - 浏览器用本机 Edge（channel msedge），不另下 Chromium；
   - 测试独占前端 48137 / 后端 48138，不复用已有服务；
   - 前端产物写入 .e2e-dist，不修改正式 dist/；
   - 后端由 Playwright 启动，工坊库使用内存库，退出即销毁；
   - 伪麦克风参数让 F-07 跟读录音可以在 headless 下走完入库链路。 */
import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const FRONTEND_PORT = 48137;
const BACKEND_PORT = 48138;
const frontendOrigin = 'http://127.0.0.1:' + FRONTEND_PORT;
const backendOrigin = 'http://127.0.0.1:' + BACKEND_PORT;

export default defineConfig({
  testDir: 'tests/e2e',
  testIgnore: /evidence\.spec\.js/,
  timeout: 30000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: frontendOrigin,
    headless: true,
    viewport: { width: 1280, height: 800 },
    channel: 'msedge',
    launchOptions: {
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    },
    permissions: ['microphone'],
  },
  webServer: [
    {
      cwd: root,
      command: 'node backend/server.js',
      url: backendOrigin + '/api/seed-data',
      env: {
        BACKEND_HOST: '127.0.0.1',
        BACKEND_PORT: String(BACKEND_PORT),
        WORKSHOP_DB: ':memory:',
      },
      reuseExistingServer: false,
      timeout: 30000,
    },
    {
      cwd: root,
      command: 'npm run build:e2e && npm run preview -- --host 127.0.0.1 --port ' + FRONTEND_PORT,
      url: frontendOrigin,
      env: {
        LINGNAN_API_PORT: String(BACKEND_PORT),
        LINGNAN_BUILD_OUT: '.e2e-dist',
      },
      reuseExistingServer: false,
      timeout: 180000,
    },
  ],
});
