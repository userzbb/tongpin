import { createDecipheriv, createSign, createVerify, randomUUID } from 'node:crypto';
import { gunzipSync } from 'node:zlib';

/**
 * 支付供应商抽象。默认 mock（本地直接确认）；
 * 微信走 APIv3：请求 RSA-SHA256 签名，回调验签 + AES-256-GCM 解密。
 */
export type PaymentIntent = {
  type: 'mock' | 'qrcode' | 'redirect';
  payload: Record<string, unknown>;
};

export type NotifyResult = {
  orderId: string;
  amountCents: number;
  paidAt: string;
  transactionId: string;
};

export type RefundResult = {
  status: 'succeeded' | 'processing' | 'failed';
  providerRef: string;
};

export type BillRow = {
  outTradeNo: string;
  amountCents: number;
  tradeState: string;
};

export interface PaymentProvider {
  readonly name: string;
  createPayment(order: { id: string; amountCents: number; description: string }): Promise<PaymentIntent>;
  parseNotify(headers: Record<string, string | undefined>, rawBody: string): Promise<NotifyResult>;
  refund(input: { outTradeNo: string; refundNo: string; amountCents: number; totalCents: number; reason: string }): Promise<RefundResult>;
  fetchBill(billDate: string): Promise<BillRow[]>;
}

class MockPayment implements PaymentProvider {
  readonly name = 'mock';

  async createPayment(order: { id: string; amountCents: number }): Promise<PaymentIntent> {
    return { type: 'mock', payload: { orderId: order.id, confirmWith: 'POST /orders/:id/pay' } };
  }

  async parseNotify(): Promise<NotifyResult> {
    throw Object.assign(new Error('mock 支付没有回调'), { code: 'BAD_REQUEST' });
  }

  async refund(input: { refundNo: string }): Promise<RefundResult> {
    return { status: 'succeeded', providerRef: `mock-refund-${input.refundNo}` };
  }

  async fetchBill(): Promise<BillRow[]> {
    // mock 不产生账单：对账会报「本地有、账单无」，正好用来演示差异
    return [];
  }
}

/** 微信交易账单 CSV → 结构化行；按表头找列，避免列顺序变化 */
export function parseBillCsv(csv: string): BillRow[] {
  const lines = csv.split('\n').map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const header = lines[0].split(',').map((cell) => cell.trim());
  const iOrder = header.indexOf('商户订单号');
  const iAmount = header.indexOf('订单金额');
  const iState = header.indexOf('交易状态');
  if (iOrder < 0 || iAmount < 0) return [];

  return lines
    .slice(1)
    .filter((line) => !line.startsWith('总交易单数'))
    .map((line) => {
      const cells = line.split(',');
      return {
        outTradeNo: (cells[iOrder] ?? '').replace(/`/g, '').trim(),
        amountCents: Math.round(Number(cells[iAmount] ?? 0) * 100),
        tradeState: (cells[iState] ?? '').trim(),
      };
    });
}

type WechatConfig = {
  mchid: string;
  appid: string;
  serialNo: string;
  privateKey: string;
  platformPublicKey: string;
  apiV3Key: string;
  notifyUrl: string;
};

class WechatPay implements PaymentProvider {
  readonly name = 'wechat';
  #cfg: WechatConfig;

  constructor(cfg: WechatConfig) {
    this.#cfg = cfg;
  }

  get #base(): string {
    return process.env.WECHAT_BASE_URL ?? 'https://api.mch.weixin.qq.com';
  }

  /** APIv3 签名串：method\nurl\ntimestamp\nnonce\nbody\n */
  #authorization(method: string, urlPath: string, body: string): string {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomUUID().replace(/-/g, '');
    const message = `${method}\n${urlPath}\n${timestamp}\n${nonce}\n${body}\n`;
    const signature = createSign('RSA-SHA256').update(message).sign(this.#cfg.privateKey, 'base64');
    return `WECHATPAY2-SHA256-RSA2048 mchid="${this.#cfg.mchid}",nonce_str="${nonce}",signature="${signature}",timestamp="${timestamp}",serial_no="${this.#cfg.serialNo}"`;
  }

  async createPayment(order: { id: string; amountCents: number; description: string }): Promise<PaymentIntent> {
    const body = JSON.stringify({
      appid: this.#cfg.appid,
      mchid: this.#cfg.mchid,
      description: order.description,
      out_trade_no: order.id,
      notify_url: this.#cfg.notifyUrl,
      amount: { total: order.amountCents, currency: 'CNY' },
    });
    const res = await fetch(`${this.#base}/v3/pay/transactions/native`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        authorization: this.#authorization('POST', '/v3/pay/transactions/native', body),
      },
      body,
    });
    const json = (await res.json().catch(() => ({}))) as { code_url?: string; message?: string };
    if (!res.ok || !json.code_url) {
      throw Object.assign(new Error(json.message ?? `微信下单失败（${res.status}）`), { code: 'PAYMENT_FAILED' });
    }
    return { type: 'qrcode', payload: { codeUrl: json.code_url, orderId: order.id } };
  }

  #verify(headers: Record<string, string | undefined>, rawBody: string): void {
    const timestamp = headers['wechatpay-timestamp'];
    const nonce = headers['wechatpay-nonce'];
    const signature = headers['wechatpay-signature'];
    if (!timestamp || !nonce || !signature) {
      throw Object.assign(new Error('缺少微信支付签名头'), { code: 'BAD_REQUEST' });
    }
    if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
      throw Object.assign(new Error('回调时间戳超时'), { code: 'BAD_REQUEST' });
    }
    const ok = createVerify('RSA-SHA256')
      .update(`${timestamp}\n${nonce}\n${rawBody}\n`)
      .verify(this.#cfg.platformPublicKey, signature, 'base64');
    if (!ok) throw Object.assign(new Error('回调验签失败'), { code: 'UNAUTHORIZED' });
  }

  async parseNotify(headers: Record<string, string | undefined>, rawBody: string): Promise<NotifyResult> {
    this.#verify(headers, rawBody);
    const body = JSON.parse(rawBody) as {
      event_type?: string;
      resource?: { ciphertext: string; nonce: string; associated_data?: string };
    };
    if (body.event_type !== 'TRANSACTION.SUCCESS' || !body.resource) {
      throw Object.assign(new Error('非支付成功事件'), { code: 'BAD_REQUEST' });
    }

    const { ciphertext, nonce, associated_data: aad } = body.resource;
    const data = Buffer.from(ciphertext, 'base64');
    const authTag = data.subarray(data.length - 16);
    const payload = data.subarray(0, data.length - 16);
    const decipher = createDecipheriv('aes-256-gcm', Buffer.from(this.#cfg.apiV3Key, 'utf8'), Buffer.from(nonce, 'utf8'));
    if (aad) decipher.setAAD(Buffer.from(aad, 'utf8'));
    decipher.setAuthTag(authTag);
    const plain = Buffer.concat([decipher.update(payload), decipher.final()]).toString('utf8');

    const order = JSON.parse(plain) as {
      out_trade_no: string;
      transaction_id: string;
      success_time?: string;
      amount?: { total: number };
    };
    return {
      orderId: order.out_trade_no,
      amountCents: order.amount?.total ?? 0,
      paidAt: order.success_time ?? new Date().toISOString(),
      transactionId: order.transaction_id,
    };
  }

  async refund(input: { outTradeNo: string; refundNo: string; amountCents: number; totalCents: number; reason: string }): Promise<RefundResult> {
    const body = JSON.stringify({
      out_trade_no: input.outTradeNo,
      out_refund_no: input.refundNo,
      reason: input.reason,
      amount: { refund: input.amountCents, total: input.totalCents, currency: 'CNY' },
    });
    const res = await fetch(`${this.#base}/v3/refund/domestic/refunds`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        authorization: this.#authorization('POST', '/v3/refund/domestic/refunds', body),
      },
      body,
    });
    const json = (await res.json().catch(() => ({}))) as { status?: string; refund_id?: string; message?: string };
    if (!res.ok) {
      throw Object.assign(new Error(json.message ?? `退款失败（${res.status}）`), { code: 'PAYMENT_FAILED' });
    }
    return {
      status: json.status === 'SUCCESS' ? 'succeeded' : json.status === 'PROCESSING' ? 'processing' : 'failed',
      providerRef: json.refund_id ?? input.refundNo,
    };
  }

  async fetchBill(billDate: string): Promise<BillRow[]> {
    const path = `/v3/bill/tradebill?bill_date=${billDate}&bill_type=ALL`;
    const res = await fetch(`${this.#base}${path}`, {
      headers: { accept: 'application/json', authorization: this.#authorization('GET', path, '') },
    });
    const json = (await res.json().catch(() => ({}))) as { download_url?: string; message?: string };
    if (!res.ok || !json.download_url) {
      throw Object.assign(new Error(json.message ?? `账单下载失败（${res.status}）`), { code: 'PAYMENT_FAILED' });
    }

    const file = await fetch(json.download_url);
    const buffer = Buffer.from(await file.arrayBuffer());
    const csv =
      buffer[0] === 0x1f && buffer[1] === 0x8b ? gunzipSync(buffer).toString('utf8') : buffer.toString('utf8');
    return parseBillCsv(csv);
  }
}

export function paymentProvider(): PaymentProvider {
  const name = process.env.PAYMENT_PROVIDER ?? 'mock';
  if (name === 'mock') return new MockPayment();
  if (name === 'wechat') {
    const cfg = {
      mchid: process.env.WECHAT_MCHID ?? '',
      appid: process.env.WECHAT_APPID ?? '',
      serialNo: process.env.WECHAT_SERIAL ?? '',
      privateKey: process.env.WECHAT_PRIVATE_KEY ?? '',
      platformPublicKey: process.env.WECHAT_PLATFORM_PUBLIC_KEY ?? '',
      apiV3Key: process.env.WECHAT_API_V3_KEY ?? '',
      notifyUrl: process.env.WECHAT_NOTIFY_URL ?? '',
    };
    const missing = Object.entries(cfg)
      .filter(([, value]) => !value)
      .map(([key]) => key);
    if (missing.length) throw new Error(`微信支付缺少配置：${missing.join(', ')}`);
    return new WechatPay(cfg);
  }
  throw new Error(`PAYMENT_PROVIDER=${name} 未实现：请在 server/src/payment.ts 添加适配器`);
}
