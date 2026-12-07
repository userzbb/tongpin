# 支付接入

## 流程

```mermaid
sequenceDiagram
  participant App
  participant API
  participant WX as 微信支付
  App->>API: POST /orders {sku}
  API->>API: orders 插入 pending
  API->>WX: POST /v3/pay/transactions/native（RSA 签名）
  WX-->>API: code_url
  API-->>App: { orderId, intent: { type:'qrcode', codeUrl } }
  App->>用户: 展示二维码（微信扫）
  WX-->>API: POST /payments/wechat/notify（验签 + AES-GCM 解密）
  API->>API: 金额校验 → 订单 paid → 延长会员 → 发通知
  API-->>WX: { code: "SUCCESS" }
```

## 两种 provider

| provider | 行为 |
|---|---|
| `mock`（默认） | `POST /orders/:id/pay` 直接结算，用于本地与测试 |
| `wechat` | 真实下单 + 回调结算；`/orders/:id/pay` 只返回 `pending`，等回调 |

切换：`PAYMENT_PROVIDER=wechat` 并配齐 `WECHAT_*`。缺任何一项启动即报错，避免"以为接了支付其实没接"。

## 微信 APIv3 要点（已在 `server/src/payment.ts` 实现）

1. **请求签名**：`METHOD\nPATH\nTIMESTAMP\nNONCE\nBODY\n` 用商户私钥 RSA-SHA256，放到 `Authorization: WECHATPAY2-SHA256-RSA2048 ...`。
2. **回调验签**：`Wechatpay-Timestamp\nWechatpay-Nonce\nBODY\n` 用**平台公钥**验 `Wechatpay-Signature`；时间戳偏差 > 300s 直接拒。
3. **回调解密**：`resource.ciphertext` 是 AES-256-GCM，密钥为 APIv3 key（32 字节），`associated_data` 作为 AAD，末 16 字节是 authTag。
4. **幂等**：同一订单重复回调返回 SUCCESS 且不重复延长会员（`settleOrder` 里判断 `status='paid'`）。
5. **金额校验**：回调里的 `amount.total` 必须等于订单金额，不等直接拒（防篡改）。

## 端到端自测

不需要真实商户号——`server/paytest.mjs` 会：

1. 生成两对 RSA 密钥（商户 / 平台），起一个假的微信下单接口；
2. 拉起服务端（独立数据目录、独立端口）；
3. 下单 → 拿到 `code_url`；
4. 用平台私钥签回调、用 APIv3 key 加密 payload，POST 到 `/payments/wechat/notify`；
5. 断言：回调 200、会员生效、篡改签名 401、重复回调幂等。

```bash
cd server && node paytest.mjs
```

实测输出：

```
1 下单: 200 wechat qrcode weixin://wxpay/bizpayurl?pr=77f8...
2 回调: 200 {"code":"SUCCESS","message":"成功"}
3 会员: {"isMember":true,"memberUntil":"2027-01-06T16:21:25.853Z"}
4 篡改签名: 401
5 重复回调（应幂等）: 200 {"code":"SUCCESS","message":"成功"}
```

## 客户端怎么展示

- 拿到 `intent.codeUrl` 后渲染二维码（`react-native-qrcode-svg`），或用 H5 收银台跳转。
- 支付完成后轮询 `GET /me/member` 或等 WS 的 `notification.new`。
- 微信 App 内跳转需要接入微信 SDK（`react-native-wechat-lib`），并配置 AppID 与 Universal Link；当前是扫码/H5 形态。

## 退款

```
POST /admin/orders/:id/refund      Header: x-admin-token
  { "reason": "用户申请退款" }
  → { refundId, status: "succeeded" | "processing", providerRef }
```

流程：校验订单 `paid` → 写 `refunds`（一个订单只能一条）→ 调 `provider.refund`（微信 `/v3/refund/domestic/refunds`）→ 订单转 `refunded` → **收回会员权益**（`member_until = now()`）→ 通知用户。

- 只做**全额退款**；部分退款需按比例扣减权益，表和接口都留了 `amount_cents` 字段，扩展时去掉 `refunds(order_id)` 的唯一索引即可。
- 重复退款返回 `409 CONFLICT`；渠道失败返回 `PAYMENT_FAILED` 且不落 `refunded`。
- 管理接口用 `x-admin-token` 保护，未配置 `ADMIN_TOKEN` 时一律 403（默认关闭，不是默认放行）。

## 对账

```
POST /admin/reconcile          { "date": "2026-12-07" }
  → { billDate, provider, billCount, localCount, matched,
      missingLocal: string[], missingBill: string[],
      amountMismatch: [{ outTradeNo, localCents, billCents }] }

GET  /admin/reconcile/latest   → 最近一次结果
```

定时任务：

```bash
cd server && npm run reconcile            # 默认昨天
npm run reconcile 2026-12-07              # 指定日期
# 退出码：0 平账；2 有差异（适合直接接告警）
```

实现要点：

- 拉 `/v3/bill/tradebill` 拿 `download_url`，下载 gzip 的 CSV，按**表头名**取列（不依赖列序），跳过「总交易单数」汇总行。
- 与本地 `orders`（`status in ('paid','refunded')` 且 `paid_at::date = 账单日`）逐单比对，产出三类差异：**渠道有本地无**、**本地有渠道无**、**金额不一致**。
- 结果写 `reconcile_runs` 表并返回；**不自动补单/改单**——差异要人看，自动补偿会把错误放大。

实测（`server/paytest.mjs`）：

```
2 对账: {"billCount":3,"localCount":3,"matched":1,
         "missingLocal":["deadbeef..."],"missingBill":["dbc309..."],
         "amountMismatch":[{"localCents":19800,"billCents":19900}]}
3 退款: 200 {"status":"succeeded","providerRef":"REFUND-OK"}
4 会员: true → false
5 重复退款: 409 CONFLICT
6 无管理员令牌: 403 FORBIDDEN
```

## 还没做

| 项 | 影响 |
|---|---|
| 部分退款 | 接口只支持全额；表结构已留金额字段 |
| 退款回调 | 微信异步退款通知未接，目前以同步返回的 `SUCCESS` 为准 |
| 支付宝 | 只有 mock + 微信；按同接口加一个实现即可 |
| 订阅续费 | 现在是"买到某天"，不是自动续费（Apple/微信自动扣费需单独接入） |
| 优惠券/价格实验 | 无 |
| 对账告警 | 只写库并返回退出码，未接告警通道 |
