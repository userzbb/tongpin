// 微信支付回调端到端验证（自带服务端进程，独立数据目录）
import { generateKeyPairSync, createSign, createCipheriv } from 'node:crypto';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';

const PORT = 8799;
const MOCK_WX = 8798;
const API_V3_KEY = '0123456789abcdef0123456789abcdef';
const DATA_DIR = './.pgdata-paytest';

const merchant = generateKeyPairSync('rsa', { modulusLength: 2048 });
const platform = generateKeyPairSync('rsa', { modulusLength: 2048 });
const merchantPem = merchant.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const platformPub = platform.publicKey.export({ type: 'spki', format: 'pem' }).toString();

const stub = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const parsed = JSON.parse(body || '{}');
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ code_url: `weixin://wxpay/bizpayurl?pr=${parsed.out_trade_no}` }));
  });
});
await new Promise((r) => stub.listen(MOCK_WX, r));

fs.rmSync(DATA_DIR, { recursive: true, force: true });
const server = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
  env: {
    ...process.env,
    PORT: String(PORT),
    PGLITE_DIR: DATA_DIR,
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
const auth = { authorization: `Bearer ${verified.body.accessToken}`, 'content-type': 'application/json' };

const order = await api('/orders', { method: 'POST', headers: auth, body: JSON.stringify({ sku: 'member_month' }) });
console.log('1 下单:', order.status, order.body.provider, order.body.intent?.type, order.body.intent?.payload?.codeUrl ?? '');

const outTradeNo = order.body.intent.payload.codeUrl.split('pr=')[1];

const buildNotify = () => {
  const plain = JSON.stringify({
    out_trade_no: outTradeNo,
    transaction_id: '4200000000202612080000000001',
    success_time: '2026-12-08T10:00:00+08:00',
    amount: { total: order.body.amountCents, currency: 'CNY' },
  });
  const nonce = 'abcdefghijkl';
  const aad = 'transaction';
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(API_V3_KEY, 'utf8'), Buffer.from(nonce, 'utf8'));
  cipher.setAAD(Buffer.from(aad, 'utf8'));
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final(), cipher.getAuthTag()]).toString('base64');
  const body = JSON.stringify({ event_type: 'TRANSACTION.SUCCESS', resource: { ciphertext: enc, nonce, associated_data: aad } });
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signNonce = 'nonce123456789';
  const signature = createSign('RSA-SHA256')
    .update(`${timestamp}\n${signNonce}\n${body}\n`)
    .sign(platform.privateKey, 'base64');
  return { body, headers: { 'wechatpay-timestamp': timestamp, 'wechatpay-nonce': signNonce, 'wechatpay-signature': signature } };
};

const notify = buildNotify();
const paid = await fetch(`${base}/payments/wechat/notify`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...notify.headers },
  body: notify.body,
});
console.log('2 回调:', paid.status, await paid.text());

console.log('3 会员:', JSON.stringify((await api('/me/member', { headers: auth })).body));

const bad = await fetch(`${base}/payments/wechat/notify`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...notify.headers, 'wechatpay-signature': Buffer.from('tampered').toString('base64') },
  body: notify.body,
});
console.log('4 篡改签名:', bad.status);

const replay = await fetch(`${base}/payments/wechat/notify`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...notify.headers },
  body: notify.body,
});
console.log('5 重复回调（应幂等）:', replay.status, await replay.text());

server.kill();
stub.close();
fs.rmSync(DATA_DIR, { recursive: true, force: true });
