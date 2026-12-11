import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { PUBLIC_BUILD_EXCLUDE, createPublicCopyFilterPlugin } from './scripts/build-public-filter.mjs';

// base 用相对路径：构建产物可放在任意子路径或直接静态托管
// E2E 通过环境变量改用独立端口与独立产物目录，避免测试复用开发服务或改写正式 dist/。
const apiPort = process.env.LINGNAN_API_PORT || '3001';
const buildOutDir = process.env.LINGNAN_BUILD_OUT || 'dist';
const apiProxy = {
  '/api': {
    target: 'http://127.0.0.1:' + apiPort,
    changeOrigin: true,
  },
};

// public/ 下的兼容页不走 Vite 的源码 HTML 目录回退。
function legacyYinggeEntry(server) {
  server.middlewares.use((req, _res, next) => {
    if (/^\/yingge\/?(?:\?|$)/.test(req.url || '')) {
      req.url = req.url.replace(/^\/yingge\/?(?=\?|$)/, '/yingge/index.html');
    }
    next();
  });
}

export default defineConfig({
  base: './',
  server: {
    port: 5173, proxy: apiProxy,
    // 归档验证副本和历史备份不属于开发服务页面。
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.verify-temp/**', '**/backups/**'] },
  },
  preview: { port: 4173, proxy: apiProxy },
  // 构建期 public 受限复制：排除用户确认未展示的 6 件素材（原件仍保留在 public/ 内，不移动不删除）。
  // 排除清单在 scripts/build-public-filter.mjs 里按需追加；详见该文件头注释。
  plugins: [
    createPublicCopyFilterPlugin({ exclude: PUBLIC_BUILD_EXCLUDE }),
    { name: 'lingnan:legacy-yingge-entry', configureServer: legacyYinggeEntry, configurePreviewServer: legacyYinggeEntry },
  ],
  build: {
    outDir: buildOutDir,
    target: 'es2020',
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('index.html', import.meta.url)),
        // 美食合成猜菜是独立页面：它的全局样式与 document 级监听都留在自己的文档里，由 #food-quiz 以 iframe 内嵌。
        foodQuiz: fileURLToPath(new URL('food-quiz.html', import.meta.url)),
      },
      output: {
        // three/webgpu 体积大且极少变动，单独成 chunk：改业务代码时用户的渲染库缓存不失效。
        // 注意：atlas3d 仍由 main.js 动态 import 触发，首屏需要 3D 时才会请求这两个 chunk。
        manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined),
      },
    },
    // three/webgpu 压缩后约 840 kB，是首屏 3D 地图的已知成本（`?map=svg` 可完全跳开）。
    // 该阈值只用于压掉针对这一个库的重复告警；主入口 chunk 仍须保持在 500 kB 以下，改动后请人工核对。
    chunkSizeWarningLimit: 900,
    // 关闭 Vite 默认的全量 public 复制，改由上面的插件做精确排除
    copyPublicDir: false,
  },
});