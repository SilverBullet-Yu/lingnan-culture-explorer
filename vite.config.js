import { defineConfig } from 'vite';

// base 用相对路径：构建产物可放在任意子路径或直接静态托管
export default defineConfig({
  base: './',
  server: { port: 5173 },
  preview: { port: 4173 },
  build: { target: 'es2020' }
});
