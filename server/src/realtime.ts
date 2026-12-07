import type { WebSocket } from 'ws';
import { query } from './db.ts';
import { pushToUser } from './push.ts';

const clients = new Map<string, Set<WebSocket>>();

export function register(userId: string, ws: WebSocket): void {
  const set = clients.get(userId) ?? new Set<WebSocket>();
  set.add(ws);
  clients.set(userId, set);
}

export function unregister(userId: string, ws: WebSocket): void {
  clients.get(userId)?.delete(ws);
}

/** 只推给在线的本人；离线用户靠 /notifications 补 */
export function emit(userId: string, event: string, data: unknown): void {
  const set = clients.get(userId);
  if (!set) return;
  const payload = JSON.stringify({ event, data });
  for (const ws of set) {
    if (ws.readyState === ws.OPEN) ws.send(payload);
  }
}

export type NotifyKind = 'like' | 'match' | 'message' | 'system' | 'moderation';

/** 通知落库 + 实时推送，两步都要，离线也能看到 */
export async function notify(
  userId: string,
  kind: NotifyKind,
  title: string,
  body: string | null,
  data: Record<string, unknown> = {},
): Promise<void> {
  await query(
    'insert into notifications (user_id, kind, title, body, data) values ($1::uuid,$2,$3,$4,$5::jsonb)',
    [userId, kind, title, body, JSON.stringify(data)],
  );
  emit(userId, 'notification.new', { kind, title, body, data });
  // 推送失败不影响主流程
  void pushToUser(userId, title, body, data).catch((e: unknown) => {
    console.error('[push] failed', e);
  });
}

export function onlineCount(): number {
  return clients.size;
}
