# CI / CD

## 现有 workflow

| 文件 | 触发 | 做什么 |
|---|---|---|
| `.github/workflows/ci.yml` | push main / PR / 手动 | 三个并行 job |
| `.github/workflows/android.yml` | 手动 / 推 `v*` tag | EAS 云构建 APK/AAB |
| `.github/workflows/release.yml` | 推 `v*` tag / 手动 | GitHub runner 本地编译 APK → 创建 Release 并附产物 |

### ci.yml 的三个 job

| job | 步骤 | 防的是什么 |
|---|---|---|
| `server` | `npm ci` → `npm run typecheck` → `npm run paytest` | 类型回归；支付链路（签名/验签/解密/退款/对账）被改坏 |
| `app` | `npm ci` → `npm run typecheck` → `npm run export:android` | 类型回归；模块图打不出 Hermes bundle |
| `db` | `npm i --no-save @electric-sql/pglite` → `node verify.mjs` → `node verify-idempotent.mjs` | schema 数据路径坏掉；DDL 不能重复执行 |

`paytest` 是自包含的：自己生成 RSA 密钥、起假微信网关、拉起服务端，不需要真实商户号。

### 本地等价命令

```bash
cd server && npm run typecheck && npm run paytest
cd app    && npm run typecheck && npm run export:android
cd db     && npm i --no-save @electric-sql/pglite && node verify.mjs && node verify-idempotent.mjs
```

## Android 构建（需要 secret）

推 tag 或手动运行 `Android build`：

1. 在仓库 Settings → Secrets 添加 `EXPO_TOKEN`（expo.dev → Access tokens）。
2. 可选：Settings → Variables 添加 `EXPO_PUBLIC_API_BASE`，默认 `https://api.tongpin.app/v1`。
3. 手动触发时选 `preview`（APK，可直装）或 `production`（AAB，用于上架）。

```bash
git tag v1.0.0 && git push origin v1.0.0
```

构建在 EAS 云端跑，本机不需要 Android SDK；产物在 expo.dev 控制台，`eas submit` 可直传商店。

## 发 Release

```bash
git tag v1.0.0
git push origin v1.0.0
```

`release.yml` 会：

1. 用 runner 自带的 Android SDK + JDK 17，`expo prebuild` 生成原生工程；
2. `./gradlew assembleRelease` 编译 APK；
3. 重命名为 `tongpin-v1.0.0.apk`，附 SHA256；
4. `softprops/action-gh-release` 创建 Release，正文里写明签名方式与安装须知。

产物同时作为 workflow artifact 保留 14 天。

### 签名说明（重要）

RN 模板的 `release` 构建默认用 **debug keystore** 签名——能装、能测，**不能上架**。
正式发布走两条路之一：

- `android.yml` 的 EAS 构建（EAS 托管 keystore，产出 AAB）；
- 自建 keystore：把 `ANDROID_KEYSTORE_BASE64`、别名、密码存进 Secrets，在 prebuild 后写 `signingConfigs.release`，再 `assembleRelease`。

## 还没接的 CD

**API 没有自动部署**，因为目标平台与凭据未定。选定后加一个 job 即可，以 Fly.io 为例：

```yaml
  deploy:
    needs: [server, app, db]
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: superfly/flyctl-actions/setup-flyctl@master
      - run: flyctl deploy --remote-only
        env:
          FLY_API_TOKEN: ${{ secrets.FLY_API_TOKEN }}
```

需要的 secret：`FLY_API_TOKEN`（或 Render/Railway 的等价物）；数据库用托管 Postgres，`DATABASE_URL` 配在平台侧而不是仓库里。

## 建议补的检查（按性价比）

| 检查 | 价值 |
|---|---|
| `expo-doctor` | 依赖版本与 SDK 不匹配（升级时最容易踩） |
| `lint`（eslint + prettier） | 现在没有 lint 配置，风格全靠约定 |
| E2E（Playwright 跑 web 构建） | 目前靠人工点检，回归成本会随功能增长 |
| 覆盖率门禁 | `paytest` 之外基本没有单测 |
