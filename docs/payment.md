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

## 还没做

| 项 | 影响 |
|---|---|
| 退款 | 无退款接口；线上需要，且要写审计日志 |
| 对账 | 没有定时拉 `/v3/bill` 对账；建议每日跑一次并告警差额 |
| 支付宝 | 只有 mock + 微信；支付宝按同样接口加一个实现即可 |
| 订阅续费 | 现在是"买到某天"，不是自动续费（Apple/微信自动扣费需单独接入） |
| 优惠券/价格实验 | 无 |
