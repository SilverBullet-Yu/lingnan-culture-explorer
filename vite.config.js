import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// base 用相对路径：构建产物可放在任意子路径或直接静态托管
// 多页：岭南（index.html）为主应用，英歌（yingge/index.html）作为内嵌子应用，
// 由岭南 #yingge 路由以 iframe 全屏挂载。两套源码/主题/存储互不干扰。
export default defineConfig({
  base: './',
  server: { port: 5173 },
  preview: { port: 4173 },
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('index.html', import.meta.url)),
        yingge: fileURLToPath(new URL('yingge/index.html', import.meta.url)),
      },
    },
  },
});