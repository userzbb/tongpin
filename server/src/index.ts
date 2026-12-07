import { Hono, type Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { serve } from '@hono/node-server';
import { WebSocketServer } from 'ws';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { randomInt } from 'node:crypto';
import { driverName, one, query } from './db.ts';
import { seed } from './seed.ts';
import { consumeOtp, issueRefresh, otpCooldown, phoneHash, revokeRefresh, rotateRefresh, signAccess, storeOtp, verifyAccess } from './auth.ts';
import { isProduction, smsProvider } from './sms.ts';
import { moderationProvider } from './moderation.ts';
import { paymentProvider } from './payment.ts';
import { defaultBillDate, latestReconcile, runReconcile } from './reconcile.ts';
import { createUpload, storage, uploadRoot, verifyUploadToken } from './media.ts';
import { decodeGeohashCenter, distanceMeters, encodeGeohash } from './geo.ts';
import { emit, notify, register, unregister } from './realtime.ts';

await seed();

const ME = '00000000-0000-4000-8000-000000000001';
const PRIVACY_VERSION = '2026-11';

const OTP_CODE_TTL_NOTE = '5 分钟内有效，最多尝试 5 次';

type UserRow = {
  id: string;
  nickname: string;
  birthday: string;
  city: string | null;
  district: string | null;
  job: string | null;
  mbti: string | null;
  bio: string | null;
  avatar_url: string | null;
  verified_at: string | null;
  last_seen_at: string;
  member_until: string | null;
  tags: string[] | null;
  score: number | null;
  distance_m: number | null;
};

const ageOf = (birthday: string) => {
  const born = new Date(birthday);
  const now = new Date();
  let years = now.getFullYear() - born.getFullYear();
  const monthDiff = now.getMonth() - born.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < born.getDate())) years -= 1;
  return years;
};

const toUser = (row: UserRow, hideDistance = false) => ({
  id: row.id,
  name: row.nickname,
  age: ageOf(row.birthday),
  mbti: row.mbti ?? '',
  city: row.city ?? '',
  district: row.district ?? '',
  ...(hideDistance ? {} : { distanceKm: Math.round(((row.distance_m ?? 0) / 1000) * 10) / 10 }),
  photo: row.avatar_url,
  bio: row.bio ?? '',
  tags: row.tags ?? [],
  verified: Boolean(row.verified_at),
  matchPct: row.score ?? 0,
  online: Date.now() - new Date(row.last_seen_at).getTime() < 5 * 60 * 1000,
});

const USER_SELECT = `
  select u.id, u.nickname, u.birthday, u.city, u.district, u.job, u.mbti, u.bio, u.avatar_url,
         u.verified_at, u.last_seen_at, u.member_until,
         coalesce((select array_agg(tag order by tag) from user_interests i where i.user_id = u.id), '{}') as tags
    from users u`;

type ViewerPrefs = {
  seeking: 'male' | 'female' | 'all';
  ageMin: number;
  ageMax: number;
  distanceKm: number;
  verifiedOnly: boolean;
  hideDistance: boolean;
  personalized: boolean;
  sameCityOnly: boolean;
  city: string | null;
};

async function prefsOf(viewer: string): Promise<ViewerPrefs> {
  const row = await one<{
    seeking: string; city: string | null; age_min: number; age_max: number; distance_km: number;
    verified_only: boolean; hide_distance: boolean; personalized_feed: boolean; same_city_only: boolean;
  }>(
    `select u.seeking, u.city, p.age_min, p.age_max, p.distance_km, p.verified_only,
            p.hide_distance, p.personalized_feed, p.same_city_only
       from users u join user_prefs p on p.user_id = u.id where u.id = $1::uuid`,
    [viewer],
  );
  return {
    seeking: (row?.seeking as ViewerPrefs['seeking']) ?? 'all',
    ageMin: row?.age_min ?? 18,
    ageMax: row?.age_max ?? 80,
    distanceKm: row?.distance_km ?? 100,
    verifiedOnly: row?.verified_only ?? false,
    hideDistance: row?.hide_distance ?? false,
    personalized: row?.personalized_feed ?? true,
    sameCityOnly: row?.same_city_only ?? false,
    city: row?.city ?? null,
  };
}

async function userWithScore(viewer: string, peer: string) {
  const row = await one<UserRow>(
    `select sub.*, s.score, s.distance_m from (${USER_SELECT} where u.id = $1::uuid) sub
       left join feed_scores s on s.user_id = $2::uuid and s.peer_id = sub.id`,
    [peer, viewer],
  );
  if (!row) return null;
  const prefs = await prefsOf(viewer);
  return toUser(row, prefs.hideDistance);
}

async function isMember(userId: string): Promise<boolean> {
  const row = await one<{ active: boolean }>(
    'select (member_until is not null and member_until > now()) as active from users where id = $1::uuid',
    [userId],
  );
  return Boolean(row?.active);
}

async function meDto(userId: string) {
  const row = await one<UserRow>(`${USER_SELECT} where u.id = $1::uuid`, [userId]);
  if (!row) throw fail('NOT_FOUND', '用户不存在');
  const counts = await one<{ likes: number; matches: number; visitors: number }>(
    `select (select count(*)::int from likes where to_user = $1::uuid) as likes,
            (select count(*)::int from matches where status = 'active' and (user_a = $1::uuid or user_b = $1::uuid)) as matches,
            (select count(*)::int from reports where target_id = $1::uuid)::int as visitors`,
    [userId],
  );
  return {
    id: row.id,
    name: row.nickname,
    age: ageOf(row.birthday),
    bio: row.bio ?? '',
    tags: row.tags ?? [],
    city: row.city ?? '',
    job: row.job ?? '',
    mbti: row.mbti ?? '',
    photo: row.avatar_url,
    verified: Boolean(row.verified_at),
    memberUntil: row.member_until,
    likesReceived: counts?.likes ?? 0,
    matches: counts?.matches ?? 0,
    visitors: counts?.visitors ?? 0,
  };
}

const app = new Hono();
app.use('*', cors({ origin: '*' }));

// 容器/负载均衡探针：不查库，只看进程与驱动
app.get('/health', (c) =>
  c.json({ ok: true, driver: driverName, payment: process.env.PAYMENT_PROVIDER ?? 'mock', uptime: process.uptime() }),
);

const errorCode = (err: unknown): string =>
  typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string' ? err.code : 'INTERNAL';

const STATUS_BY_CODE: Record<string, ContentfulStatusCode> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  UNDERAGE: 403,
  NEED_VERIFY: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  CONTENT_BLOCKED: 422,
  TOO_MANY_REQUESTS: 429,
  BAD_CODE: 400,
  BAD_REQUEST: 400,
};

app.onError((err, c) => {
  const code = errorCode(err);
  const status = STATUS_BY_CODE[code] ?? 500;
  return c.json({ code, message: err.message }, status);
});

const authed = async (c: Context) => {
  const header = c.req.header('authorization') ?? '';
  const claims = verifyAccess(header.replace(/^Bearer\s+/i, ''));
  if (!claims) throw Object.assign(new Error('登录已失效，请重新登录'), { code: 'UNAUTHORIZED' });
  return claims.sub;
};

const fail = (code: string, message: string) => Object.assign(new Error(message), { code });

// ---------- auth ----------

const BAD_CODE_HINT = '验证码不正确或已过期';

app.post('/v1/auth/sms/code', async (c) => {
  const { phone } = z.object({ phone: z.string().regex(/^1\d{10}$/) }).parse(await c.req.json());
  const hash = phoneHash(phone);

  const wait = await otpCooldown(hash);
  if (wait > 0) {
    c.header('Retry-After', String(wait));
    throw Object.assign(new Error(`请 ${wait} 秒后再试`), { code: 'TOO_MANY_REQUESTS' });
  }

  // 本地/演示容器可以显式打开；生产不设这个变量 → 真随机码，且不回传
  const allowDevCode = process.env.ALLOW_DEV_CODE === 'true' || !isProduction();
  const code = allowDevCode ? '123456' : String(randomInt(100000, 999999));
  await storeOtp(hash, code);
  await smsProvider().send(phone, code);

  // 开发环境把码回给前端，方便自动化；生产绝不返回
  return c.json({ sent: true, ...(allowDevCode ? { devCode: code, note: OTP_CODE_TTL_NOTE } : {}) });
});

app.post('/v1/auth/sms/verify', async (c) => {
  const body = z.object({ phone: z.string(), code: z.string().length(6), deviceId: z.string().optional() }).parse(await c.req.json());
  const hash = phoneHash(body.phone);

  const result = await consumeOtp(hash, body.code);
  if (result === 'expired') throw fail('BAD_CODE', '验证码已过期，请重新获取');
  if (result === 'too_many') throw fail('TOO_MANY_REQUESTS', '尝试次数过多，请重新获取验证码');
  if (result !== 'ok') throw fail('BAD_CODE', BAD_CODE_HINT);

  let user = await one<{ id: string }>('select id from users where phone_hash = decode($1,\'hex\')', [hash]);
  const isNewUser = !user;
  if (!user) {
    // 新号即注册：先建最小档案，生日在同意页补填（18+ 由那一步把关）
    user = await one<{ id: string }>(
      `insert into users (phone_hash, phone_masked, nickname, birthday, gender, seeking, status)
       values (decode($1,'hex'), $2, $3, '2000-01-01', 'other', 'all', 'active')
       returning id`,
      [hash, `1${body.phone.slice(1, 3)}****${body.phone.slice(-4)}`, `用户${body.phone.slice(-4)}`],
    );
    if (user) await query('insert into user_prefs (user_id) values ($1::uuid) on conflict do nothing', [user.id]);
  }
  if (!user) throw fail('INTERNAL', '注册失败');

  return c.json({
    accessToken: signAccess(user.id),
    refreshToken: await issueRefresh(user.id, body.deviceId ?? null),
    isNewUser,
  });
});

app.post('/v1/auth/refresh', async (c) => {
  const { refreshToken } = z.object({ refreshToken: z.string() }).parse(await c.req.json());
  const rotated = await rotateRefresh(refreshToken);
  if (!rotated) throw Object.assign(new Error('登录已失效，请重新登录'), { code: 'UNAUTHORIZED' });
  return c.json({ accessToken: signAccess(rotated.userId), refreshToken: rotated.refreshToken });
});

app.post('/v1/auth/logout', async (c) => {
  const { refreshToken } = z.object({ refreshToken: z.string() }).parse(await c.req.json());
  await revokeRefresh(refreshToken);
  return c.body(null, 204);
});

// ---------- me ----------

app.get('/v1/me', async (c) => {
  const me = await authed(c);
  return c.json(await meDto(me));
});

app.patch('/v1/me', async (c) => {
  const me = await authed(c);
  const body = z
    .object({
      name: z.string().min(1).max(12).optional(),
      bio: z.string().max(120).optional(),
      job: z.string().max(20).optional(),
      mbti: z.string().max(4).optional(),
      tags: z.array(z.string()).max(8).optional(),
    })
    .parse(await c.req.json());

  if (body.name) await query('update users set nickname = $2, updated_at = now() where id = $1::uuid', [me, body.name]);
  if (body.bio !== undefined) await query('update users set bio = $2, updated_at = now() where id = $1::uuid', [me, body.bio]);
  if (body.job) await query('update users set job = $2 where id = $1::uuid', [me, body.job]);
  if (body.mbti) await query('update users set mbti = $2 where id = $1::uuid', [me, body.mbti]);
  if (body.tags) {
    await query('delete from user_interests where user_id = $1::uuid', [me]);
    for (const tag of body.tags) {
      await query('insert into user_interests (user_id, tag) values ($1::uuid,$2)', [me, tag]);
    }
  }
  return c.json(await meDto(me));
});

// ---------- prefs ----------

const prefsDto = (row: Record<string, unknown>) => ({
  gender: row.seeking === 'all' && row.gender === 'female' ? '女生' : row.seeking === 'female' ? '女生' : '都可以',
  ageRange: [Number(row.age_min), Number(row.age_max)] as [number, number],
  distanceKm: Number(row.distance_km),
  showOnline: Boolean(row.show_online),
  verifiedOnly: Boolean(row.verified_only),
  hideDistance: Boolean(row.hide_distance),
  photoVisibility: row.photo_visibility === 'all' ? '所有匹配' : '仅匹配对象',
  personalizedFeed: Boolean(row.personalized_feed),
  pushEnabled: Boolean(row.push_enabled),
});

app.get('/v1/me/prefs', async (c) => {
  const me = await authed(c);
  const row = await one(
    `select p.*, u.gender, u.seeking from user_prefs p join users u on u.id = p.user_id where p.user_id = $1::uuid`,
    [me],
  );
  if (!row) throw fail('NOT_FOUND', '偏好不存在');
  return c.json(prefsDto(row));
});

app.patch('/v1/me/prefs', async (c) => {
  const me = await authed(c);
  const body = z
    .object({
      gender: z.enum(['男生', '女生', '都可以']).optional(),
      ageRange: z.tuple([z.number().int().min(18), z.number().int().max(80)]).optional(),
      distanceKm: z.number().int().min(1).max(100).optional(),
      showOnline: z.boolean().optional(),
      verifiedOnly: z.boolean().optional(),
      hideDistance: z.boolean().optional(),
      personalizedFeed: z.boolean().optional(),
      pushEnabled: z.boolean().optional(),
    })
    .parse(await c.req.json());

  const map: Array<[keyof typeof body, string, string]> = [
    ['distanceKm', 'distance_km', 'int'],
    ['showOnline', 'show_online', 'bool'],
    ['verifiedOnly', 'verified_only', 'bool'],
    ['hideDistance', 'hide_distance', 'bool'],
    ['personalizedFeed', 'personalized_feed', 'bool'],
    ['pushEnabled', 'push_enabled', 'bool'],
  ];
  for (const [key, column, kind] of map) {
    const value = body[key];
    if (value === undefined) continue;
    await query(`update user_prefs set ${column} = $2::${kind}, updated_at = now() where user_id = $1::uuid`, [
      me,
      value,
    ]);
  }
  if (body.ageRange) {
    await query('update user_prefs set age_min = $2, age_max = $3 where user_id = $1::uuid', [me, body.ageRange[0], body.ageRange[1]]);
  }
  if (body.gender) {
    await query('update users set seeking = $2 where id = $1::uuid', [me, body.gender === '都可以' ? 'all' : 'female']);
  }
  const row = await one(
    `select p.*, u.gender, u.seeking from user_prefs p join users u on u.id = p.user_id where p.user_id = $1::uuid`,
    [me],
  );
  return c.json(prefsDto(row ?? {}));
});

// ---------- consents ----------

app.get('/v1/me/consents', async (c) => {
  const me = await authed(c);
  const row = await one<{ privacy_version: string; birthday: string }>(
    `select c.privacy_version, u.birthday from consents c join users u on u.id = c.user_id
      where c.user_id = $1::uuid order by c.accepted_at desc limit 1`,
    [me],
  );
  return c.json({
    privacyVersion: row?.privacy_version ?? PRIVACY_VERSION,
    accepted: Boolean(row),
    birthday: row?.birthday ?? null,
    ageVerified: Boolean(row),
  });
});

app.post('/v1/me/consents', async (c) => {
  const me = await authed(c);
  const body = z
    .object({ privacyVersion: z.string(), birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })
    .parse(await c.req.json());

  const age = ageOf(body.birthday);
  if (age < 18) throw fail('UNDERAGE', '未满 18 周岁不能注册');

  const already = await one('select 1 from consents where user_id = $1::uuid', [me]);
  if (already) throw fail('CONFLICT', '生日已锁定，不可修改');

  await query('update users set birthday = $2 where id = $1::uuid', [me, body.birthday]);
  await query(
    `insert into consents (user_id, privacy_version, ip) values ($1::uuid,$2,'0.0.0.0'::inet)
     on conflict (user_id, privacy_version) do nothing`,
    [me, body.privacyVersion],
  );
  return c.json({ privacyVersion: body.privacyVersion, accepted: true, birthday: body.birthday, ageVerified: true });
});

// ---------- 位置 ----------

/**
 * 只收经纬度做一次编码，立刻丢弃：
 *   1. 客户端拿到 GPS → 本地 encode 也可，服务端再兜底一次
 *   2. 落库只有 geohash_500m（约 1.2km 网格）+ 城市/区县
 *   3. 距离用两个网格中心点算，误差 ≤ 一个网格
 */
app.post('/v1/me/location', async (c) => {
  const me = await authed(c);
  const body = z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      city: z.string().max(20).optional(),
      district: z.string().max(20).optional(),
    })
    .parse(await c.req.json());

  const hash = encodeGeohash(body.lat, body.lng);
  const origin = decodeGeohashCenter(hash);

  await query(
    `update users
        set geohash_500m = $2, city = coalesce($3, city), district = coalesce($4, district), geo_updated_at = now()
      where id = $1::uuid`,
    [me, hash, body.city ?? null, body.district ?? null],
  );

  // 重算我与他人的距离；没有分数的新用户按共同兴趣冷启动
  const peers = await query<{ id: string; geohash: string | null }>(
    `select id, geohash_500m as geohash from users
      where id <> $1::uuid and status = 'active' and deleted_at is null`,
    [me],
  );
  for (const peer of peers) {
    const distance = peer.geohash ? distanceMeters(origin, decodeGeohashCenter(peer.geohash)) : 100000;
    await query(
      `insert into feed_scores (user_id, peer_id, score, distance_m)
       values ($1::uuid, $2::uuid,
               least(95, 50 + 10 * (select count(*)::int from user_interests a
                                      join user_interests b on a.tag = b.tag
                                     where a.user_id = $1::uuid and b.user_id = $2::uuid)), $3)
       on conflict (user_id, peer_id) do update
         set distance_m = excluded.distance_m, updated_at = now()`,
      [me, peer.id, distance],
    );
  }

  const row = await one<{ city: string | null; district: string | null; geo_updated_at: string }>(
    'select city, district, geo_updated_at from users where id = $1::uuid',
    [me],
  );
  return c.json({
    city: row?.city ?? null,
    district: row?.district ?? null,
    geoUpdatedAt: row?.geo_updated_at ?? null,
    // 不回传 hash，客户端不需要知道自己在哪个网格
  });
});

// ---------- feed ----------

async function feedPage(viewer: string, cursor: string | null) {
  const offset = cursor ? Number(cursor) : 0;
  const prefs = await prefsOf(viewer);
  const order = prefs.personalized
    ? 's.score desc, s.distance_m asc'
    : 'u.last_seen_at desc';

  const rows = await query<UserRow>(
    `select sub.*, s.score, s.distance_m
       from (${USER_SELECT}
              where u.id <> $1::uuid
                and u.status = 'active'
                and u.deleted_at is null
                and ($3::text = 'all' or u.gender = $3::text)
                and date_part('year', age(u.birthday)) between $4 and $5
                and ($6::boolean = false or u.verified_at is not null)
                and ($8::boolean = false or u.city = $9::text)) sub
       join feed_scores s on s.user_id = $1::uuid and s.peer_id = sub.id
      where s.distance_m <= $7 * 1000
        and not exists (select 1 from likes l where l.from_user = $1::uuid and l.to_user = sub.id)
        and not exists (select 1 from passes p where p.from_user = $1::uuid and p.to_user = sub.id)
        and not exists (select 1 from blocks b where b.blocker_id = $1::uuid and b.blocked_id = sub.id)
      order by ${order}
      limit 10 offset $2`,
    [viewer, offset, prefs.seeking, prefs.ageMin, prefs.ageMax, prefs.verifiedOnly, prefs.distanceKm, prefs.sameCityOnly, prefs.city ?? ''],
  );
  const items = rows.map((row) => toUser(row, prefs.hideDistance));
  return { items, nextCursor: items.length === 10 ? String(offset + 10) : null };
}

app.get('/v1/feed', async (c) => {
  const me = await authed(c);
  return c.json(await feedPage(me, c.req.query('cursor') ?? null));
});

// ---------- likes / passes ----------

app.post('/v1/likes', async (c) => {
  const me = await authed(c);
  const body = z.object({ userId: z.string().uuid(), kind: z.enum(['like', 'super']).default('like') }).parse(await c.req.json());
  if (body.userId === me) throw fail('BAD_REQUEST', '不能喜欢自己');

  const peer = await userWithScore(me, body.userId);
  if (!peer) throw fail('NOT_FOUND', '用户不存在');

  await query(
    'insert into likes (from_user, to_user, kind) values ($1::uuid,$2::uuid,$3) on conflict do nothing',
    [me, body.userId, body.kind],
  );

  const existing = await one<{ id: string }>(
    `select id from matches where (user_a = least($1::uuid,$2::uuid) and user_b = greatest($1::uuid,$2::uuid)) and status = 'active'`,
    [me, body.userId],
  );
  if (existing) return c.json({ matched: true, matchId: existing.id, user: peer });

  const reciprocal = await one('select 1 from likes where from_user = $2::uuid and to_user = $1::uuid', [me, body.userId]);
  const matched = Boolean(reciprocal) || body.kind === 'super' || peer.matchPct >= 85;
  if (!matched) return c.json({ matched: false, matchId: null, user: peer });

  const created = await one<{ id: string }>(
    `insert into matches (user_a, user_b) values (least($1::uuid,$2::uuid), greatest($1::uuid,$2::uuid))
     on conflict (user_a, user_b) do update set status = 'active'
     returning id`,
    [me, body.userId],
  );
  emit(body.userId, 'match.new', { matchId: created?.id, from: me });
  await notify(body.userId, 'match', '有人和你同频了', '现在可以开始聊天', { matchId: created?.id });
  return c.json({ matched: true, matchId: created?.id ?? null, user: peer });
});

app.post('/v1/passes', async (c) => {
  const me = await authed(c);
  const body = z.object({ userId: z.string().uuid() }).parse(await c.req.json());
  await query('insert into passes (from_user, to_user) values ($1::uuid,$2::uuid) on conflict do nothing', [me, body.userId]);
  return c.body(null, 204);
});

app.get('/v1/likes/received', async (c) => {
  const me = await authed(c);
  const rows = await query<{ id: string; kind: string; created_at: string; peer_id: string }>(
    `select l.id::text, l.kind, l.created_at, l.from_user as peer_id from likes l
      where l.to_user = $1::uuid
        and not exists (select 1 from blocks b where b.blocker_id = $1::uuid and b.blocked_id = l.from_user)
        and not exists (select 1 from blocks b where b.blocker_id = l.from_user and b.blocked_id = $1::uuid)
      order by l.created_at desc`,
    [me],
  );
  const filter = c.req.query('filter') ?? 'all';
  const filtered = filter === 'super' ? rows.filter((r) => r.kind === 'super') : rows;
  // 会员全解锁；非会员只解 2 个身份
  const member = await isMember(me);
  const unlocked = new Set((member ? filtered : filtered.slice(0, 2)).map((r) => r.id));
  const items = [];
  for (const row of filtered) {
    const user = unlocked.has(row.id) ? await userWithScore(me, row.peer_id) : null;
    items.push({ id: row.id, user, at: new Date(row.created_at).toLocaleString('zh-CN'), kind: row.kind, locked: !user });
  }
  return c.json(items);
});

// ---------- conversations ----------

app.get('/v1/conversations', async (c) => {
  const me = await authed(c);
  const rows = await query<{
    match_id: string;
    peer_id: string;
    last_message_at: string;
    body: string | null;
    kind: string | null;
    unread: number;
  }>('select * from conversation_inbox($1::uuid)', [me]);

  const items = [];
  for (const row of rows) {
    const user = await userWithScore(me, row.peer_id);
    if (!user) continue;
    items.push({
      matchId: row.match_id,
      user,
      lastMessage: row.kind
        ? {
            id: `${row.match_id}-last`,
            matchId: row.match_id,
            mine: false,
            kind: row.kind === 'voice' ? 'voice' : 'text',
            text: row.kind === 'text' ? row.body : undefined,
            duration: '0:08',
            createdAt: new Date(row.last_message_at).toLocaleString('zh-CN'),
            status: 'read',
          }
        : null,
      unread: Number(row.unread),
      updatedAt: new Date(row.last_message_at).toLocaleString('zh-CN'),
    });
  }
  return c.json(items);
});

app.get('/v1/matches/:id', async (c) => {
  const me = await authed(c);
  const matchId = c.req.param('id');
  const match = await one<{ user_a: string; user_b: string }>('select user_a, user_b from matches where id = $1::uuid', [matchId]);
  if (!match) throw fail('NOT_FOUND', '会话不存在');
  const peerId = match.user_a === me ? match.user_b : match.user_a;
  const user = await userWithScore(me, peerId);

  await query('update messages set read_at = now() where match_id = $1::uuid and sender_id <> $2::uuid and read_at is null', [
    matchId,
    me,
  ]);
  const rows = await query<{ id: string; sender_id: string; kind: string; body: string | null; media_url: string | null; duration_s: number | null; created_at: string }>(
    `select id::text, sender_id, kind, body, media_url, duration_s, created_at from messages
      where match_id = $1::uuid and (review_state = 'approved' or sender_id = $2::uuid)
      order by created_at asc`,
    [matchId, me],
  );
  return c.json({
    user,
    messages: rows.map((row) => ({
      id: row.id,
      matchId,
      mine: row.sender_id === me,
      kind: row.kind === 'voice' ? 'voice' : 'text',
      text: row.body ?? undefined,
      mediaUrl: row.media_url ? `${new URL(c.req.url).origin}/files/${row.media_url}` : undefined,
      duration: row.duration_s ? `0:0${row.duration_s}` : undefined,
      createdAt: new Date(row.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      status: 'read',
    })),
  });
});

app.post('/v1/matches', async (c) => {
  const me = await authed(c);
  const body = z.object({ userId: z.string().uuid() }).parse(await c.req.json());
  const row = await one<{ id: string }>(
    `insert into matches (user_a, user_b) values (least($1::uuid,$2::uuid), greatest($1::uuid,$2::uuid))
     on conflict (user_a, user_b) do update set status = 'active'
     returning id`,
    [me, body.userId],
  );
  return c.json({ matchId: row?.id });
});

app.post('/v1/matches/:id/messages', async (c) => {
  const me = await authed(c);
  const matchId = c.req.param('id');
  const body = z
    .object({
      text: z.string().min(1).max(1000).optional(),
      kind: z.enum(['text', 'voice']).default('text'),
      mediaKey: z.string().optional(),
      duration: z.number().int().min(1).max(120).optional(),
    })
    .parse(await c.req.json());
  const match = await one('select 1 from matches where id = $1::uuid and (user_a = $2::uuid or user_b = $2::uuid)', [
    matchId,
    me,
  ]);
  if (!match) throw fail('NOT_FOUND', '会话不存在');
  if (body.kind === 'text' && !body.text) throw fail('BAD_REQUEST', '消息不能为空');
  if (body.kind === 'voice' && (!body.mediaKey || !body.duration)) throw fail('BAD_REQUEST', '语音缺少文件或时长');

  // 落库即 pending：审核通过前对方看不到
  const row = await one<{ id: string; created_at: string }>(
    `insert into messages (match_id, sender_id, kind, body, media_url, duration_s, review_state)
     values ($1::uuid,$2::uuid,$3,$4,$5,$6,'pending')
     returning id::text, created_at`,
    [matchId, me, body.kind, body.text ?? null, body.mediaKey ?? null, body.duration ?? null],
  );
  if (!row) throw fail('INTERNAL', '发送失败');

  const provider = moderationProvider();
  const verdict =
    body.kind === 'voice'
      ? { verdict: 'review' as const, labels: ['audio_pending'], score: 0.5 }
      : await provider.classify(body.text ?? '');
  await query(
    `insert into moderation_results (target_kind, target_id, provider, verdict, score, labels)
     values ('message', $1, $2, $3, $4, $5::jsonb)`,
    [row.id, provider.name, verdict.verdict, verdict.score, JSON.stringify(verdict.labels)],
  );

  if (verdict.verdict === 'block') {
    await query("update messages set review_state = 'rejected' where id = $1::uuid", [row.id]);
    throw Object.assign(new Error('内容包含违规信息，已拦截'), { code: 'CONTENT_BLOCKED' });
  }
  if (verdict.verdict === 'pass') {
    await query("update messages set review_state = 'approved' where id = $1::uuid", [row.id]);
  }
  await query('update matches set last_message_at = now() where id = $1::uuid', [matchId]);

  const peer = await one<{ peer_id: string }>(
    `select case when user_a = $2::uuid then user_b else user_a end as peer_id from matches where id = $1::uuid`,
    [matchId, me],
  );
  if (peer?.peer_id) {
    const preview = body.kind === 'voice' ? '[语音]' : (body.text ?? '').slice(0, 40);
    emit(peer.peer_id, 'message.new', { matchId, text: preview, from: me });
    await notify(peer.peer_id, 'message', '新消息', preview, { matchId });
  }

  return c.json({
    id: row.id,
    matchId,
    mine: true,
    kind: body.kind,
    text: body.text,
    duration: body.duration ? `0:${String(body.duration).padStart(2, '0')}` : undefined,
    mediaKey: body.mediaKey,
    createdAt: new Date(row.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    status: verdict.verdict === 'pass' ? 'sent' : 'pending',
    moderated: verdict.verdict,
  });
});

app.get('/v1/users/:id', async (c) => {
  const me = await authed(c);
  const user = await userWithScore(me, c.req.param('id'));
  if (!user) throw fail('NOT_FOUND', '用户不存在');
  const origin = new URL(c.req.url).origin;
  const photos = await query<{ url: string }>(
    `select url from user_photos where user_id = $1::uuid and review_state = 'approved' order by position`,
    [user.id],
  );
  return c.json({ ...user, photos: photos.map((p) => `${origin}/files/${p.url}`) });
});

// ---------- safety ----------

app.post('/v1/me/delete', async (c) => {
  const me = await authed(c);
  await query(
    `update users
        set status = 'deleted', deleted_at = now(),
            phone_hash = decode(md5(random()::text || clock_timestamp()::text),'hex'),
            nickname = '已注销用户', bio = null, avatar_url = null
      where id = $1::uuid`,
    [me],
  );
  await query('update matches set status = $2 where user_a = $1::uuid or user_b = $1::uuid', [me, 'blocked']);
  await query('update refresh_tokens set revoked_at = now() where user_id = $1::uuid and revoked_at is null', [me]);
  return c.body(null, 204);
});

app.post('/v1/reports', async (c) => {
  const me = await authed(c);
  const body = z
    .object({ userId: z.string().uuid(), reason: z.string(), note: z.string().max(200).optional() })
    .parse(await c.req.json());
  await query(
    `insert into reports (reporter_id, target_id, target_kind, reason, note) values ($1::uuid,$2::uuid,'profile',$3,$4)`,
    [me, body.userId, body.reason, body.note ?? null],
  );
  return c.body(null, 204);
});

app.post('/v1/blocks', async (c) => {
  const me = await authed(c);
  const body = z.object({ userId: z.string().uuid() }).parse(await c.req.json());
  await query('insert into blocks (blocker_id, blocked_id) values ($1::uuid,$2::uuid) on conflict do nothing', [me, body.userId]);
  await query(
    `update matches set status = 'blocked'
      where (user_a = least($1::uuid,$2::uuid) and user_b = greatest($1::uuid,$2::uuid))`,
    [me, body.userId],
  );
  return c.body(null, 204);
});

// ---------- 媒体上传 ----------

app.post('/v1/uploads/presign', async (c) => {
  const me = await authed(c);
  const { contentType } = z.object({ contentType: z.string() }).parse(await c.req.json());
  const driver = storage();
  const upload = createUpload(driver, me, contentType);
  const origin = new URL(c.req.url).origin;
  return c.json({ ...upload, uploadUrl: `${origin}${upload.uploadUrl}`, publicUrl: `${origin}${upload.publicUrl}` });
});

app.put('/v1/uploads/put', async (c) => {
  const key = c.req.query('key') ?? '';
  const token = c.req.query('token') ?? '';
  const driver = storage();
  if (!key || !verifyUploadToken(driver, token, key)) throw fail('UNAUTHORIZED', '上传链接无效或已过期');

  const contentType = c.req.header('content-type') ?? 'application/octet-stream';
  const body = new Uint8Array(await c.req.arrayBuffer());
  await driver.put(key, body, contentType);
  return c.json({ key, url: `/files/${key}`, bytes: body.byteLength });
});

app.get('/files/:key{.+}', async (c) => {
  const key = decodeURIComponent(c.req.param('key'));
  const file = await storage().get(key);
  if (!file) return c.notFound();
  const buffer = new ArrayBuffer(file.body.byteLength);
  new Uint8Array(buffer).set(file.body);
  return new Response(buffer, {
    headers: { 'content-type': file.contentType, 'cache-control': 'public, max-age=86400' },
  });
});

// ---------- 我的照片 ----------

const photoDto = (row: { id: string; url: string; position: number; review_state: string }) => ({
  id: row.id,
  url: row.url.startsWith('/') ? row.url : `/files/${row.url}`,
  position: row.position,
  state: row.review_state,
});

app.get('/v1/me/photos', async (c) => {
  const me = await authed(c);
  const rows = await query<{ id: string; url: string; position: number; review_state: string }>(
    `select id::text, url, position, review_state from user_photos
      where user_id = $1::uuid order by position`,
    [me],
  );
  return c.json(rows.map(photoDto));
});

app.post('/v1/me/photos', async (c) => {
  const me = await authed(c);
  const { key } = z.object({ key: z.string().min(3) }).parse(await c.req.json());
  if (!key.startsWith(`${me}/`)) throw fail('FORBIDDEN', '只能上传到自己的目录');

  const provider = moderationProvider();
  const verdict = await provider.classifyImage({ key, bytes: 0 });
  if (verdict.verdict === 'block') throw Object.assign(new Error('图片未通过审核'), { code: 'CONTENT_BLOCKED' });

  const next = await one<{ position: number }>(
    'select coalesce(max(position) + 1, 0) as position from user_photos where user_id = $1::uuid',
    [me],
  );
  const row = await one<{ id: string; url: string; position: number; review_state: string }>(
    `insert into user_photos (user_id, url, position, review_state)
     values ($1::uuid,$2,$3,$4) returning id::text, url, position, review_state`,
    [me, key, next?.position ?? 0, verdict.verdict === 'review' ? 'pending' : 'approved'],
  );
  await query(
    `insert into moderation_results (target_kind, target_id, provider, verdict, score, labels)
     values ('photo', $1, $2, $3, $4, $5::jsonb)`,
    [row?.id ?? key, provider.name, verdict.verdict, verdict.score, JSON.stringify(verdict.labels)],
  );

  // 还没有头像时，第一张通过审核的照片就是头像
  if (row && verdict.verdict !== 'review') {
    const origin = new URL(c.req.url).origin;
    await query(
      'update users set avatar_url = $2 where id = $1::uuid and (avatar_url is null or avatar_url = \'\')',
      [me, `${origin}/files/${key}`],
    );
  }
  return c.json(row ? photoDto(row) : null);
});

app.delete('/v1/me/photos/:id', async (c) => {
  const me = await authed(c);
  await query('delete from user_photos where id = $1::uuid and user_id = $2::uuid', [c.req.param('id'), me]);
  return c.body(null, 204);
});

// ---------- 会员 ----------

const SKUS: Record<string, { cents: number; days: number; title: string }> = {
  member_month: { cents: 2800, days: 30, title: '同频会员 · 月卡' },
  member_year: { cents: 19800, days: 365, title: '同频会员 · 年卡' },
};

app.get('/v1/me/member', async (c) => {
  const me = await authed(c);
  const row = await one<{ member_until: string | null }>('select member_until from users where id = $1::uuid', [me]);
  return c.json({ isMember: Boolean(row?.member_until && new Date(row.member_until) > new Date()), memberUntil: row?.member_until ?? null });
});

async function settleOrder(orderId: string, providerRef: string): Promise<{ isMember: boolean; memberUntil: string | null }> {
  const order = await one<{ id: string; user_id: string; sku: string; status: string }>(
    'select id::text, user_id, sku, status from orders where id = $1::uuid',
    [orderId],
  );
  if (!order) throw fail('NOT_FOUND', '订单不存在');
  if (order.status === 'paid') {
    const row = await one<{ member_until: string | null }>('select member_until from users where id = $1::uuid', [order.user_id]);
    return { isMember: true, memberUntil: row?.member_until ?? null };
  }

  const item = SKUS[order.sku];
  await query("update orders set status = 'paid', paid_at = now(), provider_ref = $2 where id = $1::uuid", [order.id, providerRef]);
  const updated = await one<{ member_until: string }>(
    `update users
        set member_until = greatest(coalesce(member_until, now()), now()) + ($2 || ' days')::interval
      where id = $1::uuid returning member_until`,
    [order.user_id, String(item.days)],
  );
  await notify(order.user_id, 'system', '会员已开通', `${item.title}，有效期至 ${updated?.member_until ?? ''}`, { sku: order.sku });
  return { isMember: true, memberUntil: updated?.member_until ?? null };
}

app.post('/v1/orders', async (c) => {
  const me = await authed(c);
  const { sku } = z.object({ sku: z.string() }).parse(await c.req.json());
  const item = SKUS[sku];
  if (!item) throw fail('BAD_REQUEST', '未知商品');

  const provider = paymentProvider();
  const order = await one<{ id: string }>(
    `insert into orders (user_id, sku, amount_cents, provider) values ($1::uuid,$2,$3,$4) returning id::text`,
    [me, sku, item.cents, provider.name],
  );
  if (!order) throw fail('INTERNAL', '下单失败');

  const intent = await provider.createPayment({ id: order.id.replace(/-/g, ''), amountCents: item.cents, description: item.title });
  return c.json({ orderId: order.id, sku, amountCents: item.cents, title: item.title, provider: provider.name, status: 'pending', intent });
});

app.post('/v1/orders/:id/pay', async (c) => {
  const me = await authed(c);
  const order = await one<{ id: string; status: string }>(
    'select id::text, status from orders where id = $1::uuid and user_id = $2::uuid',
    [c.req.param('id'), me],
  );
  if (!order) throw fail('NOT_FOUND', '订单不存在');
  if (order.status === 'paid') throw fail('CONFLICT', '订单已支付');

  const provider = paymentProvider();
  if (provider.name !== 'mock') {
    // 真实支付由回调结算，这里只回状态
    return c.json({ status: 'pending', hint: '等待支付平台回调' });
  }
  const result = await settleOrder(order.id, 'mock');
  return c.json(result);
});

app.post('/v1/payments/wechat/notify', async (c) => {
  const provider = paymentProvider();
  if (provider.name !== 'wechat') throw fail('BAD_REQUEST', '当前未启用微信支付');

  const rawBody = await c.req.text();
  const headers: Record<string, string | undefined> = {
    'wechatpay-timestamp': c.req.header('wechatpay-timestamp'),
    'wechatpay-nonce': c.req.header('wechatpay-nonce'),
    'wechatpay-signature': c.req.header('wechatpay-signature'),
    'wechatpay-serial': c.req.header('wechatpay-serial'),
  };

  const result = await provider.parseNotify(headers, rawBody);
  const order = await one<{ id: string; amount_cents: number }>(
    'select id::text, amount_cents from orders where id = $1::uuid',
    [result.orderId],
  );
  if (!order) throw fail('NOT_FOUND', '订单不存在');
  if (order.amount_cents !== result.amountCents) {
    throw fail('BAD_REQUEST', '金额不一致，疑似篡改');
  }

  await settleOrder(order.id, result.transactionId);
  return c.json({ code: 'SUCCESS', message: '成功' });
});

// ---------- 退款与对账（管理员） ----------

const adminOnly = (c: Context) => {
  const expected = process.env.ADMIN_TOKEN;
  const given = c.req.header('x-admin-token');
  if (!expected || given !== expected) throw fail('FORBIDDEN', '需要管理员令牌');
};

app.post('/v1/admin/orders/:id/refund', async (c) => {
  adminOnly(c);
  const body = z.object({ reason: z.string().max(80).default('用户申请退款') }).parse(await c.req.json().catch(() => ({})));
  const order = await one<{ id: string; user_id: string; sku: string; amount_cents: number; status: string }>(
    'select id::text, user_id, sku, amount_cents, status from orders where id = $1::uuid',
    [c.req.param('id')],
  );
  if (!order) throw fail('NOT_FOUND', '订单不存在');
  if (order.status !== 'paid') throw fail('CONFLICT', '只有已支付订单能退款');

  const existing = await one('select 1 from refunds where order_id = $1::uuid', [order.id]);
  if (existing) throw fail('CONFLICT', '该订单已有退款记录');

  const refund = await one<{ id: string }>(
    `insert into refunds (order_id, user_id, amount_cents, reason, status)
     values ($1::uuid,$2::uuid,$3,$4,'processing') returning id::text`,
    [order.id, order.user_id, order.amount_cents, body.reason],
  );
  if (!refund) throw fail('INTERNAL', '退款单创建失败');

  const provider = paymentProvider();
  const result = await provider.refund({
    outTradeNo: order.id.replace(/-/g, ''),
    refundNo: refund.id.replace(/-/g, ''),
    amountCents: order.amount_cents,
    totalCents: order.amount_cents,
    reason: body.reason,
  });

  await query('update refunds set status = $2, provider_ref = $3, refunded_at = now() where id = $1::uuid', [
    refund.id,
    result.status,
    result.providerRef,
  ]);

  if (result.status === 'failed') throw fail('PAYMENT_FAILED', '渠道退款失败');

  await query("update orders set status = 'refunded' where id = $1::uuid", [order.id]);
  // 全额退款即收回会员权益（部分退款需按比例，当前只做全额）
  await query('update users set member_until = now() where id = $1::uuid and member_until > now()', [order.user_id]);
  await notify(order.user_id, 'system', '退款已受理', `${body.reason}，金额 ¥${(order.amount_cents / 100).toFixed(2)}`, {
    orderId: order.id,
  });

  return c.json({ refundId: refund.id, status: result.status, providerRef: result.providerRef });
});

app.post('/v1/admin/reconcile', async (c) => {
  adminOnly(c);
  const body = z.object({ date: z.string().optional() }).parse(await c.req.json().catch(() => ({})));
  const report = await runReconcile(body.date ?? defaultBillDate());
  return c.json(report);
});

app.get('/v1/admin/reconcile/latest', async (c) => {
  adminOnly(c);
  const latest = await latestReconcile();
  return c.json(latest ?? null);
});

// ---------- 通知 ----------

app.get('/v1/notifications', async (c) => {
  const me = await authed(c);
  const rows = await query<{ id: string; kind: string; title: string; body: string | null; read_at: string | null; created_at: string }>(
    `select id::text, kind, title, body, read_at, created_at from notifications
      where user_id = $1::uuid order by created_at desc limit 50`,
    [me],
  );
  return c.json(rows.map((row) => ({ ...row, read: Boolean(row.read_at) })));
});

app.post('/v1/notifications/read', async (c) => {
  const me = await authed(c);
  await query('update notifications set read_at = now() where user_id = $1::uuid and read_at is null', [me]);
  return c.body(null, 204);
});

// ---------- 消息删除与会话清空 ----------

app.delete('/v1/messages/:id', async (c) => {
  const me = await authed(c);
  const row = await one<{ id: string; match_id: string }>(
    'select id::text, match_id from messages where id = $1::uuid and sender_id = $2::uuid',
    [c.req.param('id'), me],
  );
  if (!row) throw fail('NOT_FOUND', '消息不存在或不是你的');
  await query('update messages set deleted_at = now() where id = $1::uuid', [row.id]);
  return c.body(null, 204);
});

app.post('/v1/matches/:id/clear', async (c) => {
  const me = await authed(c);
  const match = await one('select 1 from matches where id = $1::uuid and (user_a = $2::uuid or user_b = $2::uuid)', [
    c.req.param('id'),
    me,
  ]);
  if (!match) throw fail('NOT_FOUND', '会话不存在');
  await query(
    'insert into match_clears (match_id, user_id) values ($1::uuid,$2::uuid) on conflict (match_id, user_id) do update set cleared_at = now()',
    [c.req.param('id'), me],
  );
  return c.body(null, 204);
});

// ---------- 设备 ----------

app.post('/v1/devices', async (c) => {
  const me = await authed(c);
  const body = z.object({ token: z.string().min(8), platform: z.enum(['android', 'ios']) }).parse(await c.req.json());
  await query(
    `insert into devices (user_id, push_token, platform) values ($1::uuid,$2,$3)
     on conflict (push_token) do update set user_id = excluded.user_id, last_seen = now()`,
    [me, body.token, body.platform],
  );
  return c.body(null, 204);
});

// ---------- bootstrap ----------

app.get('/v1/bootstrap', async (c) => {
  const me = await authed(c);
  const meRow = await one<UserRow>(`${USER_SELECT} where u.id = $1::uuid`, [me]);
  if (!meRow) throw fail('NOT_FOUND', '用户不存在');
  const prefsRow = await one(`select p.*, u.gender, u.seeking from user_prefs p join users u on u.id = p.user_id where p.user_id = $1::uuid`, [me]);
  const consentRow = await one('select privacy_version from consents where user_id = $1::uuid limit 1', [me]);
  const unread = await one<{ c: number }>(
    `select count(*)::int c from messages m join matches mt on mt.id = m.match_id
      where (mt.user_a = $1::uuid or mt.user_b = $1::uuid) and m.sender_id <> $1::uuid and m.read_at is null`,
    [me],
  );

  return c.json({
    me: await meDto(me),
    prefs: prefsDto(prefsRow ?? {}),
    consents: {
      privacyVersion: consentRow?.privacy_version ?? PRIVACY_VERSION,
      accepted: Boolean(consentRow),
      birthday: meRow.birthday,
      ageVerified: Boolean(consentRow),
    },
    feed: await feedPage(me, null),
    likesReceived: (await one<{ c: number }>('select count(*)::int c from likes where to_user = $1::uuid', [me]))?.c ?? 0,
    unread: unread?.c ?? 0,
  });
});

const port = Number(process.env.PORT ?? 8787);
const server = serve({ fetch: app.fetch, port }, () => {
  console.log(`同频 API on http://localhost:${port}/v1`);
});

// 实时通道：wss://host/ws?token=<accessToken>
// serve() 的返回类型含 http2 变体；这里实际是 http.Server
const wss = new WebSocketServer({ server: server as unknown as import('node:http').Server });
wss.on('connection', (ws, req) => {
  const token = new URL(req.url ?? '/', 'http://localhost').searchParams.get('token') ?? '';
  const claims = verifyAccess(token);
  if (!claims) {
    ws.close(4001, 'unauthorized');
    return;
  }
  register(claims.sub, ws);
  ws.on('close', () => unregister(claims.sub, ws));
  ws.send(JSON.stringify({ event: 'ready', data: { userId: claims.sub } }));
});
