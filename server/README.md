# 同频 API

Hono + Zod + PostgreSQL。开发期数据库是 PGlite（Postgres 16 编成 WASM），数据目录 `.pgdata/`，免安装、重启不丢。

## 运行

```bash
npm install
npm start            # http://localhost:8787/v1
npm run dev          # tsx watch，改代码自重启
```

环境变量：

| 变量 | 默认 | 说明 |
|---|---|---|
| `PORT` | `8787` | 监听端口 |
| `DATABASE_URL` | 无 | 设了就应换成 `postgres` 驱动（见 `src/db.ts`） |

## 结构

```
src/index.ts    路由、Zod 校验、鉴权中间件、DTO 映射
src/db.ts       PGlite 连接 + schema 应用；生产换 postgres-js 只改这里
src/seed.ts     7 个用户、6 个会话、推荐分数、收到的喜欢
```

schema 来自 `../db/schema.sql`，服务端只读这一份，不维护第二份 DDL。

## 开发期约定

- 验证码固定 `123456`，`POST /auth/sms/code` 不发真实短信（控制台打印）。
- token 存在进程内存的 `Map` 里，重启即失效。
- 数据落在 `.pgdata/`，重启不丢；`rm -rf .pgdata` 重置为种子数据。
- 首次启动建表并写 `_schema_version`，之后不再重复执行 DDL。

## 已完成 vs 待补

| | 状态 |
|---|---|
| 20 个端点 + 请求/响应 DTO | 完成 |
| Zod 边界校验、统一错误码 | 完成 |
| 匹配规则（互相喜欢 / 超喜欢 / 同频度阈值） | 完成 |
| 会话聚合、未读数、消息写入 | 完成 |
| 18+ 校验（服务端按生日算周岁） | 完成 |
| JWT + refresh token 轮换 | **待做**（表已建） |
| 短信服务商接入 | **待做**（`otp_codes` 表已建） |
| 机审 / 人审队列 | **待做**（`moderation_results` 表已建） |
| 限流 | **待做** |
