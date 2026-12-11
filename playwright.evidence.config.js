/* 证据截图专用配置：`npm run evidence` 触发，每次产出独立批次的整页截图，默认位于 backups/证据截图/。
   与回归套件分离（主配置已 testIgnore 本文件），避免常规测试跑出截图噪声。

   - 继承主配置：沿用 `.e2e-dist/` 隔离构建、独立前后端端口与 Edge/伪麦克风参数
   - 只跑 tests/e2e/evidence.spec.js，固定产出 10 张截图（首页、主题索引、潮汕路线、场景页、答疑、
     我的探索、三维地图悬停与进度地形、二维降级对照）
   - 输出目录可用环境变量 LINGNAN_EVIDENCE_ROOT 覆盖；backups/ 不纳入 Git
   - 超时放宽到 180s：截图含两次 reload 与三维收敛等待，主配置的 30s 不够 */
import { defineConfig } from '@playwright/test';
import base from './playwright.config.js';

export default defineConfig({
  ...base,
  testIgnore: [],
  testMatch: /evidence\.spec\.js/,
  reporter: [['list']],
  /* 10 张整页截图含两次 reload 与三维收敛等待，继承主配置的 30s 不够 */
  timeout: 180000,
});
