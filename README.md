# 同频 · 交友 App（设计 + 全栈）

[![CI](https://github.com/userzbb/tongpin/actions/workflows/ci.yml/badge.svg)](https://github.com/userzbb/tongpin/actions/workflows/ci.yml)

一个可运行的交友产品样例：Figma 级设计稿、React Native 客户端、TypeScript API、PostgreSQL 结构，四层同一套数据模型。

```mermaid
flowchart LR
  D["设计稿<br/>test_1.fig"] --- A["RN 客户端<br/>app/"]
  A -->|"fetch + Bearer"| B["API<br/>server/"]
  B -->|"SQL"| C[("PostgreSQL<br/>db/schema.sql")]
```

## 目录

```
test_1.fig          设计稿：10 屏 + 设计令牌（OpenPencil 可编辑）
src/                设计稿的 JSX 源（可重渲染进 .fig）
app/                Expo / React Native 客户端
server/             Hono API（开发期用 PGlite，零部署）
db/schema.sql       PostgreSQL 16 结构：认证、资料、互动、会话、审核、举报
docs/               接口契约与架构说明
exports/            设计预览图、RN 截图
```

## 5 分钟跑起来

```bash
# 0. 一键起全栈（Postgres + API）
cp .env.example .env && docker compose up -d --build
curl localhost:8787/health

# 1. 只看 App（内存 mock，不需要后端）
cd app && npm install && npx expo start        # 扫码进 Expo Go

# 2. 全栈：先起 API，再让 App 连它
cd server && npm install && npm start          # http://localhost:8787/v1
cd app && EXPO_PUBLIC_API_BASE=http://localhost:8787/v1 npx expo start

# 3. 校验数据库结构（真 Postgres 16 WASM）
cd db && npm i @electric-sql/pglite && node verify.mjs
```

登录：任意 11 位手机号，验证码 `123456`（开发环境固定码）。生日必须 ≥ 18 岁。

## 文档

| 文件 | 内容 |
|---|---|
| [docs/architecture.md](docs/architecture.md) | 为什么 RN 不能当服务器、三种全栈路线、选型理由、生产化缺口 |
| [docs/api.md](docs/api.md) | 20 个端点、DTO、错误码、请求预算、服务端必须兜底的校验 |
| [app/README.md](app/README.md) | 客户端结构、接口层、设计稿差异、验证记录 |
| [server/README.md](server/README.md) | API 结构、环境变量、开发约定 |
| [docs/geo.md](docs/geo.md) | 位置采集范围、距离算法与误差、同城筛选、为什么不做地图 |
| [docs/deploy.md](docs/deploy.md) | docker compose / 托管平台、环境变量、App 打包、反向代理 |
| [docs/ci.md](docs/ci.md) | CI 三个 job、支付 e2e、EAS 构建、发 Release、缺的 CD |
| [docs/payment.md](docs/payment.md) | 下单到回调的时序、微信 v3 签名与解密、幂等与对账 |
| [db/README.md](db/README.md) | 表结构约定、如何应用到真库 |

## 现状

| 模块 | 状态 |
|---|---|
| 设计稿 10 屏 + 设计令牌 | 已完成，`.fig` 可直接编辑 |
| RN 客户端 10 屏 + 全交互 | 已完成，走接口层，不写死数据 |
| API 20 端点 + Zod 校验 | 已完成，开发期 PGlite 内存库 |
| 数据库结构 | 已完成，`schema.sql` 在真 Postgres 16 上验证通过 |
| 鉴权 | 完成：`/auth/sms/code`（60s 冷却、5 分钟有效、5 次尝试）→ `/auth/sms/verify` → JWT(2h) + refresh(30d，轮换)；客户端 AsyncStorage 持久化、401 自动刷新 |
| 短信 | 抽象完成，开发用 console 适配器（控制台打印 + `devCode` 回传）；接阿里云/腾讯云只需在 `server/src/sms.ts` 加实现 |
| 内容审核 | 完成：落库 `pending` → 规则引擎 → `approved` / `rejected`；硬违规返回 `422 CONTENT_BLOCKED` |
| 举报 / 拉黑 | 完成：他人主页「…」→ 举报（资料造假/骚扰）/ 拉黑并解除匹配；拉黑后 feed、喜欢列表、会话全部过滤 |
| 位置与同城 | 完成：前台一次性取坐标 → geohash(6) 落库（不存经纬度）→ 网格中心 haversine 算距离；同城开关、城市选择、隐藏距离、拒绝授权降级。见 `docs/geo.md` |
| 照片 | 完成：相册选图 → 预签名直传 → 机审 → 九宫格管理；第一张自动成为头像 |
| 会员 | 完成：下单→支付→权益生效；微信 APIv3 签名/验签/解密、退款、对账（`npm run reconcile`），非会员只看 2 个喜欢 |
| 通知 | 完成：落库 + WS 推送，客户端通知列表与已读 |
| 实时 | 完成：`ws://host/ws?token=`，`message.new` / `match.new` / `notification.new`；聊天页订阅并重拉 |
| 语音 | 完成：录音 → 上传 → `kind=voice` 落库（音频先进入人工审核，发送者可见）→ 点击播放 |
| 推送 | 服务端完成：`devices` 登记 + `PUSH_PROVIDER` 适配器（console 实现，APNs/FCM 待接） |
| 深色模式 | 令牌已备，未接线 |
| 实名认证 | 只有状态位，流程未做 |

## 约定

- 端口：API `8787`，Web 预览 `8099`。
- 数据落在 `server/.pgdata/`（PGlite 的 Postgres 数据目录）：重启 API 不丢数据。删掉该目录即重置为种子数据。
- 图片来自 Pexels（免费商用），来源记在 `app/src/assets.ts` 的 `photoCredits`。
