import { one, query } from './db.ts';
import { paymentProvider } from './payment.ts';

export type ReconcileReport = {
  billDate: string;
  provider: string;
  billCount: number;
  localCount: number;
  matched: number;
  missingLocal: string[];
  missingBill: string[];
  amountMismatch: Array<{ outTradeNo: string; localCents: number; billCents: number }>;
};

const strip = (id: string) => id.replace(/-/g, '').toLowerCase();

/**
 * 对账：拉渠道账单，与本地已支付订单逐单比对。
 * 只报告差异，不自动改单——差异要人看，自动补偿容易把错误放大。
 */
export async function runReconcile(billDate: string): Promise<ReconcileReport> {
  const provider = paymentProvider();
  const bill = await provider.fetchBill(billDate);

  const local = await query<{ id: string; amount_cents: number }>(
    `select id::text, amount_cents from orders
      where status in ('paid','refunded') and paid_at::date = $1::date`,
    [billDate],
  );

  const localMap = new Map(local.map((row) => [strip(row.id), row.amount_cents]));
  const billMap = new Map(
    bill.filter((row) => row.tradeState === 'SUCCESS').map((row) => [strip(row.outTradeNo), row.amountCents]),
  );

  const matched: string[] = [];
  const missingLocal: string[] = [];
  const missingBill: string[] = [];
  const amountMismatch: ReconcileReport['amountMismatch'] = [];

  for (const [orderNo, billCents] of billMap) {
    const localCents = localMap.get(orderNo);
    if (localCents === undefined) {
      missingLocal.push(orderNo);
      continue;
    }
    if (localCents !== billCents) {
      amountMismatch.push({ outTradeNo: orderNo, localCents, billCents });
      continue;
    }
    matched.push(orderNo);
  }

  for (const orderNo of localMap.keys()) {
    if (!billMap.has(orderNo)) missingBill.push(orderNo);
  }

  const report: ReconcileReport = {
    billDate,
    provider: provider.name,
    billCount: billMap.size,
    localCount: localMap.size,
    matched: matched.length,
    missingLocal,
    missingBill,
    amountMismatch,
  };

  await query(
    `insert into reconcile_runs (bill_date, provider, matched, missing_local, missing_bill, amount_mismatch, report)
     values ($1::date,$2,$3,$4,$5,$6,$7::jsonb)`,
    [
      billDate,
      provider.name,
      report.matched,
      missingLocal.length,
      missingBill.length,
      amountMismatch.length,
      JSON.stringify(report),
    ],
  );

  return report;
}

export async function latestReconcile(): Promise<{ bill_date: string; provider: string; report: unknown } | null> {
  return one(`select to_char(bill_date,'YYYY-MM-DD') as bill_date, provider, report from reconcile_runs order by id desc limit 1`);
}

/** 对账日：默认昨天（渠道 T+1 出账单） */
export function defaultBillDate(now = new Date()): string {
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  return yesterday.toISOString().slice(0, 10);
}
