# 部署

## 方式一：一台机器 + docker compose（最省事）

```bash
cp .env.example .env          # 改密码与密钥
docker compose up -d --build
curl localhost:8787/health     # { ok: true, driver: "postgres", ... }
```

compose 会起两个容器：

| 服务 | 内容 | 数据 |
|---|---|---|
| `db` | postgres:16-alpine | 卷 `pgdata` |
| `api` | Node 22 + tsx | 卷 `uploads`（照片/语音） |

启动时 `ensureSchema()` 会把 `db/schema.sql` 跑一遍（全部 `IF NOT EXISTS`，可重复执行），**不需要单独的迁移步骤**。

## 方式二：托管平台（推荐生产）

| 组件 | 选型 | 说明 |
|---|---|---|
| API | Fly.io / Railway / Render | Dockerfile 直接用，健康检查 `/health` |
| 数据库 | Neon / Supabase / RDS | 拿到 `DATABASE_URL` 即可，驱动自动切到 postgres-js |
| 上传 | S3 / OSS / R2 | `STORAGE_DRIVER=s3` 需实现 `media.ts` 的驱动，接口已定 |
| App | EAS Build | `eas build -p android --profile production` |

```bash
# 只跑 API（数据库在云上）
DATABASE_URL=postgres://... JWT_SECRET=... \
UPLOAD_DIR=/data/uploads STORAGE_DRIVER=local \
node --import tsx src/index.ts
```

## 环境变量

| 变量 | 默认 | 说明 |
|---|---|---|
| `PORT` | 8787 | 监听端口 |
| `DATABASE_URL` | 空 | 设了走 postgres-js；空则用 PGlite（`.pgdata/`） |
| `PGLITE_DIR` | `../.pgdata` | PGlite 数据目录 |
| `JWT_SECRET` | dev 值 | **生产必须改** |
| `UPLOAD_SECRET` | dev 值 | 上传签名密钥，**生产必须改** |
| `UPLOAD_DIR` | `../.uploads` | 本地存储目录（`STORAGE_DRIVER=local`） |
| `STORAGE_DRIVER` | local | 其它值未实现会抛错 |
| `SMS_PROVIDER` | console | 短信服务商适配器 |
| `PUSH_PROVIDER` | console | 推送适配器 |
| `PAYMENT_PROVIDER` | mock | `mock` / `wechat` |
| `WECHAT_*` | 空 | 商户号、AppID、证书序列号、私钥、平台公钥、APIv3 密钥、回调地址 |
| `IMAGE_MODERATION` | 空 | 设 `review` 让图片进人工队列 |

> 所有 `*_PROVIDER` 填了未实现的值会**直接抛错**，不会静默降级成假实现。

## App 打包

```bash
cd app
EXPO_PUBLIC_API_BASE=https://api.your-domain.com/v1 npx expo export --platform android
# 或
eas build -p android --profile production
```

- `EXPO_PUBLIC_API_BASE` 在构建时内联，换环境要重新构建。
- 不设该变量则跑内存 mock，适合商店截图/演示。
- 上架前需要：隐私政策链接、权限用途说明（定位/相机/麦克风/通知）、软著与备案。

## 反向代理

`Caddyfile` 示例（自动 HTTPS + WebSocket）：

```
api.your-domain.com {
  reverse_proxy localhost:8787
}
```

Nginx 需要显式转发 `Upgrade`/`Connection` 头，否则 `/ws` 连不上。

## 健康与观测

- `GET /health` 返回驱动、支付 provider、uptime。
- 日志目前是 `console`；接结构化日志时把 `notify` 与请求中间件改成 pino 即可。
- 建议加：错误上报（Sentry）、慢查询日志（postgres `log_min_duration_statement`）。

## 还没做的部署项

| 项 | 说明 |
|---|---|
| 镜像构建验证 | 本机 Docker daemon 未启动，`docker compose config` 通过但未实际 build |
| 备份/恢复 | 依赖托管数据库自带备份；自建需 `pg_dump` 定时任务 |
| 灰度与回滚 | 单实例部署，未做蓝绿 |
| 限流 | 网关层做（Caddy/Cloudflare），应用内仅有发码冷却 |
