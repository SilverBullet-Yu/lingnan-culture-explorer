# 岭南游纪后端容器：只含 API 后端。前端 dist 托管在 CloudBase 静态托管，由网关同域分流。
FROM node:22-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./package.json
COPY backend ./backend
COPY src/learning-context.js ./src/learning-context.js
COPY src/route-links.js ./src/route-links.js
COPY src/atlas/config.js ./src/atlas/config.js
COPY src/food/data/recipes.js ./src/food/data/recipes.js
COPY src/food/data/encyclopedia.js ./src/food/data/encyclopedia.js
COPY public/assets/seed-data.json ./public/assets/seed-data.json
COPY public/workshop/knowledge-cards.js ./public/workshop/knowledge-cards.js

EXPOSE 3001
CMD ["node", "backend/server.js"]
