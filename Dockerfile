FROM node:22-slim

# 目录结构与仓库一致：server/src 里用 ../../db/schema.sql
WORKDIR /app/server

COPY server/package.json server/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY server/ ./
COPY db/ /app/db/

ENV NODE_ENV=production
ENV PORT=8787
EXPOSE 8787

# 有 DATABASE_URL 走 postgres-js；没有则退回 PGlite（数据目录 /app/server/.pgdata）
CMD ["npx", "tsx", "src/index.ts"]
