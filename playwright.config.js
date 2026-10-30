/* Playwright E2E 配置（交接文档 §6-10：把回归变成可复现资产）。
   - 浏览器用本机 Edge（channel msedge），不另下 Chromium；
   - webServer 先跑完整 build（generate + check:seed + vite build）再 preview，
     保证断言跑在通过种子校验的产物上；
   - 伪麦克风参数让 F-07 跟读录音可以在 headless 下走完入库链路。 */
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testIgnore: /evidence\.spec\.js/,
  timeout: 30000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    headless: true,
    viewport: { width: 1280, height: 800 },
    channel: 'msedge',
    launchOptions: {
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    },
    permissions: ['microphone'],
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 180000,
  },
});
