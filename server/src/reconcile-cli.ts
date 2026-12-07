import { closeDb } from './db.ts';
import { defaultBillDate, runReconcile } from './reconcile.ts';

// 定时任务入口：默认对昨天（渠道 T+1 出账单）
//   npm run reconcile            → 昨天
//   npm run reconcile 2026-12-07 → 指定日期
const date = process.argv[2] ?? defaultBillDate();

runReconcile(date)
  .then(async (report) => {
    console.log(JSON.stringify(report, null, 2));
    const drift = report.missingLocal.length + report.missingBill.length + report.amountMismatch.length;
    await closeDb();
    process.exit(drift === 0 ? 0 : 2);
  })
  .catch(async (error: unknown) => {
    console.error('[reconcile] failed', error);
    await closeDb();
    process.exit(1);
  });
