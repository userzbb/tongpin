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

### 现状

**没有产出任何 APK/AAB。** 目前只做过 `expo export`（JS bundle），那是给热更新用的，不是安装包。
本机也没有 Android SDK 与 JDK 17（只有 Java 26），无法本地出包。

已完成、可验证的部分：

- `app/app.json` 生产配置：包名 `app.tongpin.dating`、`versionCode`、定位/相机/麦克风/通知权限、三处权限文案。
- `app/eas.json`：`preview`（APK）/ `production`（AAB）两个 profile。
- `npx expo prebuild --platform android` 成功生成原生工程，`AndroidManifest.xml` 里权限与包名正确（生成后已删除，EAS 会重新生成）。

### 方式一：EAS 云构建（推荐，不需要本机 SDK）

```bash
npm i -g eas-cli
eas login                                  # 需要 Expo 账号
cd app
EXPO_PUBLIC_API_BASE=https://api.your-domain.com/v1 \
  eas build -p android --profile preview    # 产出 .apk，可直装
EXPO_PUBLIC_API_BASE=https://api.your-domain.com/v1 \
  eas build -p android --profile production # 产出 .aab，用于上架
```

首次构建会问：是否生成 keystore（选是，EAS 托管）、是否用 remote credentials。

注意：`EXPO_PUBLIC_*` 在构建时内联，**不同环境要各自构建一次**。

### 方式二：本地出包（Windows 已验证）

```bat
:: 需要 JDK 17 + Android SDK（本机：D:\ProgramData\Android\Sdk）
set JAVA_HOME=D:\path\to\jdk-17
set ANDROID_HOME=D:\ProgramData\Android\Sdk
cd app && npx expo prebuild --platform android
cd android && gradlew.bat assembleRelease
:: 产物：app\android\app\build\outputs\apk\release\app-release.apk
```

实测：**83MB，9 分 9 秒**，包名 `app.tongpin.dating`，minSdk 24 / targetSdk 36，
权限含定位/相机/麦克风/通知，签名 `CN=Android Debug`。

#### Windows 上的两个坑（都踩过）

1. **JDK 版本**：系统装的是 JDK 26，Gradle 9 不认；必须指到 JDK 17。
2. **路径 260 限制**：报 `ninja: error: Stat(...): Filename longer than 260 characters`。
   - 原因：Android SDK 的 `cmake;3.22.1` 和 `cmake;3.31.5` **都捆绑 ninja 1.10.2**，
     而长路径支持是 ninja **1.11** 才加的。
   - 无效尝试：只开 `LongPathsEnabled=1`、只升级 CMake 版本——ninja 本身不认。
   - 有效修法：换 ninja ≥1.11（`pip install ninja` 得到 1.13.2），覆盖
     `%ANDROID_HOME%\cmake\<ver>\bin\ninja.exe`（原件留 `.bak`）。

### 上架前还需要

| 项 | 说明 |
|---|---|
| 签名 | EAS 托管或自建 keystore；一旦上架不可更换 |
| 图标/启动图 | 已有 `assets/icon.png`、`splash-icon.png`，需按品牌替换 |
| 隐私政策 URL | 应用内与商店都要填 |
| 软著 / ICP 备案 | 国内应用商店必需 |
| 应用商店素材 | 截图、描述、分级（交友类需说明 18+） |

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
