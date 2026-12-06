import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { PUBLIC_BUILD_EXCLUDE, createPublicCopyFilterPlugin } from './scripts/build-public-filter.mjs';

// base 用相对路径：构建产物可放在任意子路径或直接静态托管
const apiProxy = {
  '/api': {
    target: 'http://127.0.0.1:3001',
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
    target: 'es2020',
    rollupOptions: { input: { main: fileURLToPath(new URL('index.html', import.meta.url)) } },
    // 关闭 Vite 默认的全量 public 复制，改由上面的插件做精确排除
    copyPublicDir: false,
  },
});