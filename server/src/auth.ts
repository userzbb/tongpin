import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { one, query } from './db.ts';

const SECRET = process.env.JWT_SECRET ?? 'dev-only-secret-change-in-prod';
const ACCESS_TTL_S = 2 * 60 * 60;
const REFRESH_TTL_S = 30 * 24 * 60 * 60;
const OTP_TTL_S = 5 * 60;
const OTP_MAX_ATTEMPTS = 5;
export const OTP_COOLDOWN_S = 60;

export type Claims = { sub: string; iat: number; exp: number };

const b64url = (buf: Buffer) => buf.toString('base64url');
const sha256hex = (value: string) => createHash('sha256').update(value).digest('hex');

/** 手机号只以哈希形式存在库里 */
export const phoneHash = (phone: string) => sha256hex(phone);

export function signAccess(userId: string): string {
  const header = b64url(Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const now = Math.floor(Date.now() / 1000);
  const payload = b64url(Buffer.from(JSON.stringify({ sub: userId, iat: now, exp: now + ACCESS_TTL_S })));
  const signature = b64url(createHmac('sha256', SECRET).update(`${header}.${payload}`).digest());
  return `${header}.${payload}.${signature}`;
}

export function verifyAccess(token: string): Claims | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expected = b64url(createHmac('sha256', SECRET).update(`${header}.${payload}`).digest());
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  let claims: Claims;
  try {
    claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Claims;
  } catch {
    return null;
  }
  if (!claims.sub || claims.exp * 1000 < Date.now()) return null;
  return claims;
}

// ---------- 验证码 ----------

export async function storeOtp(phoneHash: string, code: string): Promise<void> {
  await query(
    `insert into otp_codes (phone_hash, code_hash, sent_at, expires_at, attempts)
     values (decode($1,'hex'), decode($2,'hex'), now(), now() + ($3 || ' seconds')::interval, 0)
     on conflict (phone_hash) do update
       set code_hash = excluded.code_hash, sent_at = now(),
           expires_at = excluded.expires_at, attempts = 0`,
    [phoneHash, sha256hex(code), String(OTP_TTL_S)],
  );
}

/** 冷却中的剩余秒数；0 表示可以发送 */
export async function otpCooldown(phoneHash: string): Promise<number> {
  const row = await one<{ wait: number }>(
    `select greatest(0, ${OTP_COOLDOWN_S} - extract(epoch from (now() - sent_at)))::int as wait
       from otp_codes where phone_hash = decode($1,'hex')`,
    [phoneHash],
  );
  return row?.wait ?? 0;
}

export type OtpResult = 'ok' | 'invalid' | 'expired' | 'too_many';

/** 校验并消耗验证码；成功返回 ok */
export async function consumeOtp(phoneHash: string, code: string): Promise<OtpResult> {
  const row = await one<{ code_hash: string; expired: boolean; attempts: number }>(
    `select encode(code_hash,'hex') as code_hash,
            expires_at < now() as expired, attempts
       from otp_codes where phone_hash = decode($1,'hex')`,
    [phoneHash],
  );
  if (!row) return 'invalid';
  if (row.expired) return 'expired';
  if (row.attempts >= OTP_MAX_ATTEMPTS) return 'too_many';

  if (row.code_hash !== sha256hex(code)) {
    await query('update otp_codes set attempts = attempts + 1 where phone_hash = decode($1,\'hex\')', [phoneHash]);
    return 'invalid';
  }
  await query('delete from otp_codes where phone_hash = decode($1,\'hex\')', [phoneHash]);
  return 'ok';
}

// ---------- refresh token ----------

export async function issueRefresh(userId: string, deviceId: string | null): Promise<string> {
  const raw = randomBytes(32).toString('base64url');
  await query(
    `insert into refresh_tokens (user_id, token_hash, device_id, expires_at)
     values ($1::uuid, decode($2,'hex'), $3, now() + ($4 || ' seconds')::interval)`,
    [userId, sha256hex(raw), deviceId, String(REFRESH_TTL_S)],
  );
  return raw;
}

/** 轮换：旧 token 立刻失效，返回新的一对 */
export async function rotateRefresh(raw: string): Promise<{ userId: string; refreshToken: string } | null> {
  const hash = sha256hex(raw);
  const row = await one<{ id: string; user_id: string }>(
    `select id, user_id from refresh_tokens
      where token_hash = decode($1,'hex') and revoked_at is null and expires_at > now()`,
    [hash],
  );
  if (!row) return null;

  await query('update refresh_tokens set revoked_at = now() where id = $1::uuid', [row.id]);
  const refreshToken = await issueRefresh(row.user_id, null);
  return { userId: row.user_id, refreshToken };
}

export async function revokeRefresh(raw: string): Promise<void> {
  await query('update refresh_tokens set revoked_at = now() where token_hash = decode($1,\'hex\') and revoked_at is null', [
    sha256hex(raw),
  ]);
}

export async function revokeAllFor(userId: string): Promise<void> {
  await query('update refresh_tokens set revoked_at = now() where user_id = $1::uuid and revoked_at is null', [userId]);
}

export const accessTokenTtlSeconds = ACCESS_TTL_S;
