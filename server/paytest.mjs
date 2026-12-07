// 微信支付：下单 → 回调 → 退款 → 对账，全链路自签验证
import { generateKeyPairSync, createSign, createCipheriv } from 'node:crypto';
import { spawn } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import http from 'node:http';
import fs from 'node:fs';

const PORT = 8799;
const MOCK_WX = 8798;
const API_V3_KEY = '0123456789abcdef0123456789abcdef';
const DATA_DIR = './.pgdata-paytest';
const ADMIN_TOKEN = 'test-admin-token';

const merchant = generateKeyPairSync('rsa', { modulusLength: 2048 });
const platform = generateKeyPairSync('rsa', { modulusLength: 2048 });
const merchantPem = merchant.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const platformPub = platform.publicKey.export({ type: 'spki', format: 'pem' }).toString();

// ---- 假微信网关 ----
const paids = [];
let billCsv = '';

const stub = http.createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    if (req.url?.startsWith('/v3/pay/transactions/native')) {
      const parsed = JSON.parse(body || '{}');
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ code_url: `weixin://wxpay/bizpayurl?pr=${parsed.out_trade_no}` }));
      return;
    }
    if (req.url?.startsWith('/v3/refund/domestic/refunds')) {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ status: 'SUCCESS', refund_id: 'REFUND-OK' }));
      return;
    }
    if (req.url?.startsWith('/v3/bill/tradebill')) {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ download_url: `http://localhost:${MOCK_WX}/bill.csv` }));
      return;
    }
    if (req.url === '/bill.csv') {
      res.writeHead(200, { 'content-type': 'application/octet-stream' });
      res.end(gzipSync(Buffer.from(billCsv, 'utf8')));
      return;
    }
    res.writeHead(404).end();
  });
});
await new Promise((resolve) => stub.listen(MOCK_WX, resolve));

fs.rmSync(DATA_DIR, { recursive: true, force: true });
const server = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
  env: {
    ...process.env,
    PORT: String(PORT),
    PGLITE_DIR: DATA_DIR,
    ADMIN_TOKEN,
    PAYMENT_PROVIDER: 'wechat',
    WECHAT_MCHID: '1900000001',
    WECHAT_APPID: 'wx0000000000000000',
    WECHAT_SERIAL: 'TESTSERIAL',
    WECHAT_PRIVATE_KEY: merchantPem,
    WECHAT_PLATFORM_PUBLIC_KEY: platformPub,
    WECHAT_API_V3_KEY: API_V3_KEY,
    WECHAT_NOTIFY_URL: `http://localhost:${PORT}/v1/payments/wechat/notify`,
    WECHAT_BASE_URL: `http://localhost:${MOCK_WX}`,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
server.stderr.on('data', (d) => process.stderr.write(`[server] ${d}`));

const base = `http://localhost:${PORT}/v1`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 40; i++) {
  try {
    const res = await fetch(`${base}/me`);
    if (res.status) break;
  } catch {
    await wait(250);
  }
}

const api = async (path, init = {}) => {
  const res = await fetch(`${base}${path}`, init);
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
};

const login = async () => {
  const code = await api('/auth/sms/code', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ phone: '13800138000' }),
  });
  const verified = await api('/auth/sms/verify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ phone: '13800138000', code: code.body.devCode }),
  });
  return verified.body.accessToken;
};

const token = await login();
const auth = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };

const signNotify = (outTradeNo, total) => {
  const plain = JSON.stringify({
    out_trade_no: outTradeNo,
    transaction_id: `42000${outTradeNo.slice(0, 10)}`,
    success_time: new Date().toISOString(),
    amount: { total, currency: 'CNY' },
  });
  const nonce = 'abcdefghijkl';
  const aad = 'transaction';
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(API_V3_KEY, 'utf8'), Buffer.from(nonce, 'utf8'));
  cipher.setAAD(Buffer.from(aad, 'utf8'));
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final(), cipher.getAuthTag()]).toString('base64');
  const body = JSON.stringify({ event_type: 'TRANSACTION.SUCCESS', resource: { ciphertext: enc, nonce, associated_data: aad } });
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createSign('RSA-SHA256')
    .update(`${timestamp}\nnonce123456789\n${body}\n`)
    .sign(platform.privateKey, 'base64');
  return { body, headers: { 'wechatpay-timestamp': timestamp, 'wechatpay-nonce': 'nonce123456789', 'wechatpay-signature': signature } };
};

const notify = async (outTradeNo, total) => {
  const payload = signNotify(outTradeNo, total);
  const res = await fetch(`${base}/payments/wechat/notify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...payload.headers },
    body: payload.body,
  });
  return { status: res.status, text: await res.text() };
};

const createOrder = async (sku) => {
  const res = await api('/orders', { method: 'POST', headers: auth, body: JSON.stringify({ sku }) });
  if (res.status !== 200) throw new Error(`下单失败 ${JSON.stringify(res.body)}`);
  return { orderId: res.body.orderId, cents: res.body.amountCents, outTradeNo: res.body.intent.payload.codeUrl.split('pr=')[1] };
};

// A：正常配对；B：账单里没有；C：金额不一致
const orderA = await createOrder('member_month');
const orderB = await createOrder('member_month');
const orderC = await createOrder('member_year');
for (const order of [orderA, orderB, orderC]) {
  const r = await notify(order.outTradeNo, order.cents);
  if (r.status !== 200) throw new Error(`回调失败 ${r.status} ${r.text}`);
}
console.log('1 三笔支付完成:', [orderA, orderB, orderC].map((o) => o.cents).join('/'), '分');

// 账单：A 匹配、B 缺失、C 金额不符、另一笔渠道独有
billCsv = [
  '交易时间,商户订单号,订单金额,交易状态',
  `2026-12-08 10:00:00,${orderA.outTradeNo},${(orderA.cents / 100).toFixed(2)},SUCCESS`,
  `2026-12-08 10:05:00,${orderC.outTradeNo},${(orderC.cents / 100 + 1).toFixed(2)},SUCCESS`,
  '2026-12-08 10:09:00,deadbeefdeadbeefdeadbeefdeadbeef,50.00,SUCCESS',
  '总交易单数,3',
].join('\n');

const today = new Date().toISOString().slice(0, 10);
const reconcile = await api('/admin/reconcile', {
  method: 'POST',
  headers: { ...auth, 'x-admin-token': ADMIN_TOKEN },
  body: JSON.stringify({ date: today }),
});
console.log('2 对账:', JSON.stringify(reconcile.body));

const memberBefore = await api('/me/member', { headers: auth });
const refund = await api(`/admin/orders/${orderA.orderId}/refund`, {
  method: 'POST',
  headers: { ...auth, 'x-admin-token': ADMIN_TOKEN },
  body: JSON.stringify({ reason: '用户申请退款' }),
});
console.log('3 退款:', refund.status, JSON.stringify(refund.body));

const memberAfter = await api('/me/member', { headers: auth });
console.log('4 会员:', memberBefore.body.isMember, '→', memberAfter.body.isMember);

const again = await api(`/admin/orders/${orderA.orderId}/refund`, {
  method: 'POST',
  headers: { ...auth, 'x-admin-token': ADMIN_TOKEN },
  body: JSON.stringify({}),
});
console.log('5 重复退款:', again.status, again.body?.code);

const noAdmin = await api('/admin/reconcile', { method: 'POST', headers: auth, body: JSON.stringify({ date: today }) });
console.log('6 无管理员令牌:', noAdmin.status, noAdmin.body?.code);

server.kill();
stub.close();
fs.rmSync(DATA_DIR, { recursive: true, force: true });
