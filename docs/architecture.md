# 架构：RN 能不能全栈

## 结论

**能，但不是「App 里跑服务器」。** RN 是客户端运行时：没有入站端口、后台进程会被系统杀、没有固定地址、商店审核也不允许把 App 当服务端。所以「全栈」在 RN 语境下只有三种落地方式：

| 路线 | 形态 | 适合 |
|---|---|---|
| **BaaS** | App 直连 Supabase / Convex / Firebase，鉴权、行级权限、实时订阅都由平台给 | 小团队、要最快上线 |
| **自建 API**（本项目） | App + 一个 TypeScript 服务端，共享 DTO 与校验 | 需要审核队列、推荐服务、风控等自有逻辑 |
| **本地优先同步** | App 内 SQLite 是主库，服务端只做同步（ElectricSQL / PowerSync） | 弱网、离线场景为主 |

本项目选**自建 API**，因为交友产品有三块绕不开的自有逻辑：内容审核、推荐打分、举报处置。BaaS 做不了这些，本地优先又解决不了审核。

## 落地的栈

```mermaid
flowchart LR
  A["Expo / React Native<br/>app/src/api"] -->|"fetch + Bearer"| B["Hono API<br/>server/src"]
  B -->|"SQL"| C[("PostgreSQL 16<br/>db/schema.sql")]
  D["Zod"] -.->|"同一份字段约束"| B
  E["api/contract.ts"] -.->|"接口形状"| A
  E -.-> B
```

| 层 | 选型 | 理由 |
|---|---|---|
| 客户端 | Expo SDK 58 + React 19 + TS | 已有 10 屏 |
| 服务端 | **Hono** + `@hono/node-server` | 同语言、Web 标准 Request/Response、能迁到 Cloudflare/Deno 而不改代码 |
| 校验 | **Zod** | 请求边界校验，非法输入在进 SQL 前就挂 |
| 数据库 | **PostgreSQL 16**；开发期 **PGlite**（WASM） | 一份 `schema.sql` 两种跑法，开发不用装数据库 |
| 类型共享 | `app/src/api/types.ts` + `contract.ts` | 前端与契约同源；接真服务只换 `createHttpApi` |

## 请求链路

```
页面 → useResource(() => api.getFeed()) → createHttpApi → fetch → Hono 路由
     → zod.parse(body) → SQL → DTO 映射 → JSON → 页面状态
```

`apiTarget` 在 `app/src/api/index.ts` 里暴露当前数据源（`mock` 或 `http …`），调试时一眼看出连的是哪套。

## 跑起来

```bash
# 服务端（PGlite，无需安装数据库）
cd server && npm install && npm start        # http://localhost:8787/v1

# 客户端连真服务
cd app && EXPO_PUBLIC_API_BASE=http://localhost:8787/v1 npx expo start
# 不设这个变量就退回内存 mock，方便无障碍演示
```

真机连局域网服务：把 `localhost` 换成电脑内网 IP，例如 `http://192.168.1.8:8787/v1`。

## 换生产数据库

`server/src/db.ts` 只导出一个 `query/one`；把 PGlite 换成 `postgres` 驱动即可，SQL 不用改：

```ts
import postgres from 'postgres';
const sql = postgres(process.env.DATABASE_URL);
```

## 生产化还缺什么

| 事项 | 现状 | 上线前必须 |
|---|---|---|
| 鉴权 | 内存 token 表，固定验证码 123456 | 短信服务 + JWT + refresh token + 设备绑定 |
| 限流 | 无 | 发码 1/分钟、消息 20/分钟、举报 10/天 |
| 审核 | `moderation_results` 表在，写入是 stub | 接机审（图片/文本）+ 人审队列 + 申诉 |
| 对象存储 | 照片直接引 Pexels URL | 预签名直传 + 转码 + 水印 |
| 推送 | `devices` 表在，未接 | APNs / FCM |
| 观测 | `console.log` | 结构化日志 + 链路追踪 + 错误上报 |
| 部署 | 本地 tsx | 容器 + 托管 Postgres（Neon/Supabase）+ EAS Build 出 AAB |

## 为什么不用 Nest / Next

- **Nest**：DI、装饰器、模块拆分，对 20 个端点过重；等有 5 个团队并行时再上。
- **Next**：为 Web 渲染而生，RN 用不到 RSC；但**审核后台**适合用 Next 做，和这套 API 共用 DTO。
