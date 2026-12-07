import { query } from './db.ts';

/**
 * 推送供应商抽象：默认 console（只打日志），
 * 线上接 APNs / FCM 时在 pushProvider() 里加实现，不要在业务代码里判断平台。
 */
export interface PushProvider {
  readonly name: string;
  send(tokens: Array<{ token: string; platform: string }>, title: string, body: string | null, data: Record<string, unknown>): Promise<void>;
}

class ConsolePush implements PushProvider {
  readonly name = 'console';
  async send(tokens: Array<{ token: string; platform: string }>, title: string): Promise<void> {
    if (!tokens.length) return;
    console.log(`[push] ${tokens.length} 台设备 <- ${title}`);
  }
}

export function pushProvider(): PushProvider {
  const name = process.env.PUSH_PROVIDER ?? 'console';
  if (name === 'console') return new ConsolePush();
  throw new Error(`PUSH_PROVIDER=${name} 未实现：请在 server/src/push.ts 添加 APNs/FCM 适配器`);
}

/** 通知落库后补一次推送；失败不影响主流程 */
export async function pushToUser(userId: string, title: string, body: string | null, data: Record<string, unknown>): Promise<void> {
  const tokens = await query<{ push_token: string; platform: string }>(
    'select push_token, platform from devices where user_id = $1::uuid',
    [userId],
  );
  if (!tokens.length) return;
  await pushProvider().send(
    tokens.map((row) => ({ token: row.push_token, platform: row.platform })),
    title,
    body,
    data,
  );
}
