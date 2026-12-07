# 同频 · 接口设计文档

> 版本 v1 · 最后更新 2026-12-07 · 对应实现 `server/src/index.ts`、契约 `app/src/api/contract.ts`

## 1. 通用约定

| 项 | 约定 |
|---|---|
| Base URL | `https://api.tongpin.app/v1`（开发：`http://localhost:8787/v1`） |
| 传输 | HTTPS，JSON（`content-type: application/json; charset=utf-8`） |
| 鉴权 | `Authorization: Bearer <accessToken>`，除 `§2` 两个接口外全部需要 |
| 时间 | ISO 8601 带时区，客户端负责本地化 |
| ID | UUID v4 字符串；自增大表用字符串数字 |
| 分页 | 游标：`?cursor=<opaque>&limit=20`，响应 `{ items, nextCursor }`；不用 offset |
| 幂等 | 写接口对同一资源重复调用结果一致：`POST /likes`、`POST /passes`、`POST /blocks` 都是 upsert 语义 |
| 版本 | 路径版本 `/v1`；字段只增不删，删除走两版本弃用 |

### 1.1 错误模型

所有非 2xx 返回同一形状：

```json
{ "code": "UNDERAGE", "message": "未满 18 周岁不能注册" }
```

| HTTP | code | 触发 |
|---|---|---|
| 400 | `BAD_REQUEST` / Zod 校验失败 | 字段缺失、类型错、超长 |
| 401 | `UNAUTHORIZED` | 没带 token / token 过期或签名错 |
| 403 | `UNDERAGE` | 生日算出 < 18 周岁 |
| 403 | `NEED_VERIFY` | 未实名用户尝试发消息（预留） |
| 404 | `NOT_FOUND` | 资源不存在或无权访问（不区分，防枚举） |
| 409 | `CONFLICT` | 状态冲突（如重复绑定） |
| 422 | `CONTENT_BLOCKED` | 机审拦截（预留） |
| 429 | `TOO_MANY_REQUESTS` | 超过频控，`Retry-After` 给出等待秒数 |

### 1.2 鉴权流程（已实现：`server/src/auth.ts`）

```
POST /auth/sms/code   { phone }
     → { sent: true }                       // 60s 内重复请求返回 429

POST /auth/sms/verify { phone, code }
     → { accessToken, refreshToken, isNewUser }
       accessToken  JWT HS256，TTL 2h，payload: { sub, iat, exp, ver }
       refreshToken 32 字节随机串，服务端只存 sha256，TTL 30d，可撤可轮换

POST /auth/refresh    { refreshToken }
     → { accessToken, refreshToken }        // 旧 token 立即失效（轮换）
POST /auth/logout     { refreshToken }
     → 204
```

客户端在 401 时用 refreshToken 换新一次并重放原请求；refresh 也失效则回登录页。

### 1.3 频控（发码冷却已实现，其余待接）

| 接口 | 限制 |
|---|---|
| `POST /auth/sms/code` | 1 次/分钟/手机号，10 次/天/IP |
| `POST /likes` | 500 次/天 |
| `POST /matches/:id/messages` | 20 条/分钟/用户 |
| `POST /reports` | 10 次/天 |

---

## 2. 认证

### 2.1 `POST /auth/sms/code`

```json
{ "phone": "13800138000" }
```

| 字段 | 类型 | 说明 |
|---|---|---|
| phone | string | 11 位中国大陆手机号，服务端不落明文 |

`200`：`{ "sent": true }` · `429`：冷却中 · `400`：格式错

> 开发环境不发短信：服务端控制台打印验证码，且固定为 `123456`。

### 2.2 `POST /auth/sms/verify`

```json
{ "phone": "13800138000", "code": "123456" }
```

`200`：

```json
{ "accessToken": "eyJhbGciOi...", "refreshToken": "9f2c...", "isNewUser": false }
```

`400 BAD_CODE`：验证码错 / 过期（5 分钟）/ 尝试超过 5 次

---

## 3. 启动与账号

### 3.1 `GET /bootstrap`

冷启动合并请求：`me + prefs + consents + feed + 计数`，替代 4 次串行。

```json
{
  "me": { "id": "…", "name": "段清和", "age": 28, "bio": "…", "tags": ["咖啡探店"],
          "city": "北京", "job": "产品经理", "mbti": "INFP",
          "photo": "https://cdn/…", "verified": true, "memberUntil": null,
          "likesReceived": 4, "matches": 6, "visitors": 0 },
  "prefs": { "gender": "都可以", "ageRange": [22, 30], "distanceKm": 10,
             "showOnline": true, "verifiedOnly": true, "hideDistance": false,
             "photoVisibility": "仅匹配对象", "personalizedFeed": true, "pushEnabled": true },
  "consents": { "privacyVersion": "2026-11", "accepted": true,
                "birthday": "1998-06-12", "ageVerified": true },
  "feed": { "items": [ { "id": "…", "name": "林知夏", "age": 26, "matchPct": 92,
                         "distanceKm": 3.2, "tags": ["…"], "online": true } ],
            "nextCursor": null },
  "likesReceived": 4,
  "unread": 0
}
```

### 3.2 `GET /me` · `PATCH /me`

`PATCH` 可改 `name`(≤12)、`bio`(≤120)、`job`、`mbti`、`tags`(≤8)，返回完整 `Me`。

### 3.3 `GET /me/prefs` · `PATCH /me/prefs`

`PATCH` 只传要改的字段，返回合并后的 `Prefs`。`personalizedFeed=false` 时推荐按距离+时间排序，不再用兴趣算分（算法推荐必须有开关）。

### 3.4 `GET /me/consents` · `POST /me/consents`

```json
{ "privacyVersion": "2026-11", "birthday": "1998-06-12" }
```

服务端按生日算周岁，`< 18` 返回 `403 UNDERAGE`；生日入库后不可改（防绕过）。

---

## 4. 发现与互动

### 4.1 `GET /feed?cursor=`

排除：已 liked、已 passed、已拉黑、非 `active` 用户。

```json
{ "items": [ { "id": "…", "name": "苏晚", "age": 24, "city": "海淀区",
               "distanceKm": 8.6, "matchPct": 88, "tags": ["摄影"],
               "verified": true, "online": true, "bio": "…" } ],
  "nextCursor": "10" }
```

`matchPct` 与 `distanceKm` 来自 `feed_scores`，由推荐服务写入，客户端只读。

### 4.2 `POST /likes`

```json
{ "userId": "…", "kind": "like" }
```

`200`：

```json
{ "matched": true, "matchId": "…", "user": { "id": "…", "name": "林知夏" } }
```

匹配规则（服务端）：对方已喜欢我 → 匹配；`kind=super` → 匹配；`matchPct ≥ 85` → 匹配。**匹配结果随响应回带**，客户端不再二次查询。重复调用幂等。

### 4.3 `POST /passes`

```json
{ "userId": "…" }
```

`204`。被 pass 的人不再出现在 feed。

### 4.4 `GET /likes/received`

```json
[
  { "id": "1", "user": { "id": "…", "name": "黎莓" }, "at": "2026/12/7 15:20", "kind": "like", "locked": false },
  { "id": "2", "user": null, "at": "2026/12/7 09:20", "kind": "super", "locked": true }
]
```

非会员只解 2 个身份，其余 `user: null` + `locked: true`。身份解锁由会员服务决定，**不在客户端判断**。

---

## 5. 会话与消息

### 5.1 `GET /conversations`

```json
[
  { "matchId": "…",
    "user": { "id": "…", "name": "林知夏", "photo": "https://…" },
    "lastMessage": { "id": "…", "mine": false, "kind": "text",
                     "text": "那家咖啡店周六还去吗？", "createdAt": "…", "status": "read" },
    "unread": 2,
    "updatedAt": "2026/12/7 15:20" }
]
```

服务端聚合最后一条与未读数（`conversation_inbox()`），客户端不做 N+1。

### 5.2 `GET /matches/:id`

一次返回对方资料 + 全部消息，**并把进来的消息标记已读**。

```json
{ "user": { "id": "…", "name": "苏晚", "distanceKm": 8.6 },
  "messages": [
    { "id": "…", "matchId": "…", "mine": false, "kind": "voice",
      "duration": "0:08", "createdAt": "14:12", "status": "read" },
    { "id": "…", "matchId": "…", "mine": true, "kind": "text",
      "text": "成交。", "createdAt": "14:09", "status": "sent" }
  ] }
```

### 5.3 `POST /matches`

```json
{ "userId": "…" }
```

`200`：`{ "matchId": "…" }`。已存在则复用（从主页发起聊天用）。

### 5.4 `POST /matches/:id/messages`

```json
{ "text": "周六上午十点，国贸见？" }
```

`200`：消息对象。服务端流程：**落库 `review_state=pending` → 机审 → `approved` 才对对方可见**；拦截返回 `422 CONTENT_BLOCKED`。

### 5.5 WebSocket

```
wss://ws.tongpin.app/v1?accessToken=<jwt>
```

服务端 → 客户端事件：

| event | payload |
|---|---|
| `message.new` | `{ matchId, message }` |
| `match.new` | `{ matchId, user }` |
| `message.read` | `{ matchId, messageId, readAt }` |
| `typing` | `{ matchId, userId }` |

客户端发 `{ type: "ping" }` 保活，30s 一次。断线重连用 `lastEventId` 补拉。

---

## 6. 资料与安全

### 6.1 `GET /users/:id`

返回 `User`。查看需登录；被拉黑或已注销返回 `404`（不暴露存在性）。

### 6.2 `POST /reports`

```json
{ "userId": "…", "reason": "fake_profile", "note": "照片是网图" }
```

`reason` 枚举：`fake_profile | harassment | fraud | porn | minor | spam | other`。`204`。写入后进人审队列。

### 6.3 `POST /blocks`

```json
{ "userId": "…" }
```

`204`。双向不可见、不可搜、不可匹配；已有会话置 `status='blocked'` 立即下线。

---

## 7. 服务端必须兜底的校验

客户端校验只影响体验，以下全部在服务端做：

| 项 | 规则 |
|---|---|
| 年龄 | 生日算周岁 < 18 → `403 UNDERAGE`，且生日入库后不可改 |
| 实名 | 未认证不进推荐池、不能发消息（`403 NEED_VERIFY`） |
| 内容 | 消息/照片 `pending` 起步，`rejected` 不下发 |
| 隐私 | 位置只接受 500m 网格；`hideDistance` 时响应不带 `distanceKm` |
| 拉黑 | 双向过滤发生在 SQL 层，不依赖客户端 |
| 越权 | 所有 `/matches/:id` 校验调用者是 `user_a` 或 `user_b` |

---

## 8. 请求预算

| 场景 | 次数 |
|---|---|
| 冷启动到发现可滑 | 1（`/bootstrap`） |
| 滑 10 张卡 | 1 feed + 2 预取 + 2 次 like/pass |
| 进聊天 | 1（`/matches/:id`） |
| 发消息 | 每条 1 次 POST，收消息走 WS |
| 5 分钟典型会话 | ≈ 12 个 REST + 1 条 WS |

---

## 9. 媒体上传

两步走：先要签名，再直传对象存储（开发期落本地磁盘，接口一致）。

```
POST /uploads/presign   { contentType: "image/jpeg" }
  → { key, uploadUrl, publicUrl, expiresIn: 600 }
PUT  {uploadUrl}        <二进制>
  → { key, url: "/files/<key>", bytes }
GET  /files/<key>       → 图片/音频二进制
```

- `key` 必须形如 `<userId>/<uuid>.<ext>`，服务端校验前缀，防止写到别人目录。
- 签名是 `过期时间.HMAC(key|exp)`，10 分钟有效；过期或伪造返回 401。
- 图片审核：`POST /me/photos { key }` 时调 `classifyImage`，`block` 直接 422，`review` 落 `pending`（对方不可见）。

## 10. 会员

```
GET  /me/member            → { isMember, memberUntil }
POST /orders               { sku: "member_month" | "member_year" }
                           → { orderId, amountCents, title, status: "pending" }
POST /orders/:id/pay       → { isMember: true, memberUntil }
```

- 支付走 `PAYMENT_PROVIDER` 适配器，默认 `mock`；填其它值时**显式报错**，不静默假装支付成功。
- 会员权益：`GET /likes/received` 全解锁（非会员只解 2 个身份）。

## 11. 通知

```
GET  /notifications        → [{ id, kind, title, body, read, created_at }]
POST /notifications/read   → 204
POST /devices              { token, platform }  // 推送 token 登记
```

kind：`like | match | message | system | moderation`。落库 + 实时推送双通道，离线也能补。

## 12. 实时

```
wss://host/ws?token=<accessToken>
```

| 事件 | 载荷 |
|---|---|
| `ready` | `{ userId }` |
| `message.new` | `{ matchId, text, from }` |
| `match.new` | `{ matchId, from }` |
| `notification.new` | `{ kind, title, body, data }` |

连不上就退化为进页拉取；客户端在聊天页订阅，收到本会话的 `message.new` 直接重拉。

## 13. 语音

```
POST /matches/:id/messages
  { "kind": "voice", "mediaKey": "<key>", "duration": 7 }
  → { kind: "voice", duration: "0:07", status: "pending" }
```

- 音频与图片同一条上传链路（presign → PUT → key）。
- 音频没有机审模型，统一进入 `review`：**发送者可见、对方不可见**，待人审放行。
- `GET /matches/:id` 返回 `mediaUrl`，客户端直接播放。

## 14. 消息删除与会话清空

```
DELETE /messages/:id        → 204（只能删自己发的，软删）
POST   /matches/:id/clear   → 204（只清自己这一侧的历史）
```
