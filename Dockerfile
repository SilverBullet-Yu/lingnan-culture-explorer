# 岭南游纪演示容器：Node 22 自带 node:sqlite，后端零第三方依赖。
# 只拷贝运行时必需的文件；测试、文档、备份、node_modules 等不进镜像。
# dist 是页面本体（演示必须访问），其余静态媒体也都在其中。
FROM node:22-slim

WORKDIR /app
ENV NODE_ENV=production \
    SERVE_STATIC_DIR=/app/dist

# 后端使用 ESM（import），需要 package.json 的 "type": "module" 才能被 Node 正确加载
COPY package.json ./package.json
COPY backend ./backend
COPY src/learning-context.js ./src/learning-context.js
COPY src/route-links.js ./src/route-links.js
COPY src/atlas/config.js ./src/atlas/config.js
COPY src/food/data/recipes.js ./src/food/data/recipes.js
COPY src/food/data/encyclopedia.js ./src/food/data/encyclopedia.js
COPY public/assets/seed-data.json ./public/assets/seed-data.json
COPY public/workshop/knowledge-cards.js ./public/workshop/knowledge-cards.js
COPY dist ./dist

EXPOSE 3001
CMD ["node", "backend/server.js"]
