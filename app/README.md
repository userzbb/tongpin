# 同频 · React Native 原型

设计稿 `../test_1.fig` 的 RN 实现（Expo SDK 58 / React 19 / TypeScript）。10 屏，数据全部走后端接口层。

## 运行

```bash
cd app
npm install
npx expo start        # 扫码进 Expo Go，或按 a 起安卓模拟器
```

登录用任意 11 位手机号 + 固定测试码 `123456`。

## 两个跑法

```bash
# A. 纯前端：内存 mock（刷新回种子数据）
cd app && npx expo start

# B. 真服务端：Hono + PostgreSQL(wazm)，见 ../docs/architecture.md
cd server && npm install && npm start          # :8787
cd app && EXPO_PUBLIC_API_BASE=http://localhost:8787/v1 npx expo start
```

`EXPO_PUBLIC_API_BASE` 一设，`src/api/index.ts` 自动换成 `createHttpApi`，页面代码零改动。

## 数据层

```
src/api/types.ts       DTO（与 ../docs/api.md 一致）
src/api/contract.ts    Api 接口：19 个端点，一个文件看完后端要什么
src/api/mock.ts        in-memory 实现：延迟、校验、匹配规则、未读数都在里面
src/api/http.ts        真后端适配：fetch + Bearer token，DTO 映射（photo 字符串 → { uri }）
src/api/hooks.ts       useResource / useAction / useRefreshOnFocus
src/api/index.ts       export const api = createMockApi()
```

页面只认 `api.*`，不碰 mock 内部。接真后端：

```ts
// src/api/index.ts
export const api: Api = createHttpApi({ baseUrl: 'https://api.tongpin.app/v1' });
```

## 已接的行为（不是写死的）

| 行为 | 走到哪 |
|---|---|
| 登录 | `requestCode` → `verifyCode`，手机号/验证码格式在 mock 里校验 |
| 兴趣 | `updateMe({ tags })`，返回后「我的」跟着变 |
| 发现 | `getFeed()` 拉卡片；`like/pass` 落库，喜欢命中直接回 `matchId` |
| 匹配 | 弹层里显示双方真实头像，`/matches/:id` 进会话 |
| 消息 | `getConversations()` 拿最后一条 + 未读数；发消息后列表预览立刻更新 |
| 聊天 | `getMatch(matchId)` 一次拿对方资料和消息；发送走 `sendMessage` |
| 谁喜欢我 | `getReceivedLikes()`；非会员条目 `user: null`，只给锁卡 |
| 他人主页 | `getUser(id)`；「发消息」先 `ensureMatch` 再跳会话 |
| 我的 | `getMe()`，统计/会员到期来自服务端 |
| 编辑资料 | `updateMe`，返回时 `useRefreshOnFocus` 重新拉 |
| 设置 | `getPrefs()` 水合表单，保存走 `savePrefs` |

## 照片

`assets/avatars/*.jpg`，Pexels License（免费商用、无需署名），来源见 `src/assets.ts` 的 `photoCredits`。
线上换成 `GET /users/:id` 返回的 CDN URL，`Avatar` 已支持 `photo` 入参。

## 与设计稿的差异

1. 光斑没有真实模糊：`Glow` 用 24 层同心圆叠出径向衰减，边缘比 Figma `blur` 硬。
2. 深色模式未接线：`theme.ts` 的 `darkColors` 已备。
3. mock 是进程内存，**刷新页面数据回到种子状态**；真实后端不存在这个问题。
4. RN Web 上的 `Switch` 颜色由平台决定，安卓上是设计里的白/粉。

## 验证过

- `tsc --noEmit` 通过（TS 6.0.3 递归深，用 `node --stack-size=8000 node_modules/typescript/lib/tsc.js --noEmit`）
- `expo export --platform android` 出 Hermes bundle
- `expo export --platform web` + Chromium 390×844 走完整链路：登录 → 兴趣 → 发现 → 喜欢 → 匹配 → 聊天 → 发消息 → 列表刷新 → 谁喜欢我 → 我的 → 编辑资料保存
- 截图在 `../exports/rn/`
