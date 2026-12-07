import { createHash } from 'node:crypto';
import { ensureSchema, query } from './db.ts';
import { encodeGeohash } from './geo.ts';

const UUID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const phoneOf = (key: number) => (key === 1 ? '13800138000' : `1390000${String(key).padStart(4, '0')}`);
const hashOf = (phone: string) => createHash('sha256').update(phone).digest('hex');

const photo = (pexelsId: number) =>
  `https://images.pexels.com/photos/${pexelsId}/pexels-photo-${pexelsId}.jpeg?auto=compress&cs=tinysrgb&w=1000&h=1250&fit=crop`;

type SeedUser = {
  key: number;
  name: string;
  birthday: string;
  gender: 'male' | 'female';
  city: string;
  district: string;
  job: string;
  mbti: string;
  bio: string;
  pexels: number;
  tags: string[];
  lat: number;
  lng: number;
};

const users: SeedUser[] = [
  { key: 1, name: '段清和', birthday: '1998-03-14', gender: 'male', city: '北京', district: '朝阳区', job: '产品经理', mbti: 'INFP', bio: '做产品的，周末在攀岩馆或者家附近的咖啡馆。想找个能一起沉默也不尴尬的人。', pexels: 40268639, tags: ['咖啡探店', '攀岩', '独立电影'], lat: 39.9087, lng: 116.4575 },
  { key: 2, name: '林知夏', birthday: '2000-05-02', gender: 'female', city: '北京', district: '朝阳区', job: '品牌设计', mbti: 'INFJ', bio: '做品牌设计的，周末多半在山里或电影资料馆。不擅长寒暄，但话题对上能聊一整晚。', pexels: 1066134, tags: ['咖啡探店', '独立电影', '徒步'], lat: 39.9219, lng: 116.4436 },
  { key: 3, name: '苏晚', birthday: '2002-02-11', gender: 'female', city: '北京', district: '海淀区', job: '研究生', mbti: 'ENFP', bio: '在读研三，摄影是唯一的解压方式。喜欢在陌生城市走一整天。', pexels: 25471966, tags: ['爵士乐', '摄影', '猫奴'], lat: 39.9999, lng: 116.3264 },
  { key: 4, name: '周予安', birthday: '1997-07-19', gender: 'male', city: '北京', district: '东城区', job: '厨师', mbti: 'ISFP', bio: '做饭好吃到被朋友白嫖。理想周末是山上搭帐篷，晚上煮一锅热的。', pexels: 35514244, tags: ['做饭', '露营', '剧本杀'], lat: 39.9289, lng: 116.4164 },
  { key: 5, name: '陈屿', birthday: '1995-09-08', gender: 'male', city: '北京', district: '西城区', job: '后端开发', mbti: 'ISTJ', bio: '爬过十几座山，最想再去一次梅里。工作日是普通上班族。', pexels: 31268614, tags: ['徒步', '摄影'], lat: 39.9123, lng: 116.366 },
  { key: 6, name: '黎莓', birthday: '1999-11-23', gender: 'female', city: '北京', district: '朝阳区', job: '花店主理人', mbti: 'ESFJ', bio: '开花店的，猫派，最近在学手冲。', pexels: 7626623, tags: ['咖啡探店', '猫奴'], lat: 39.9156, lng: 116.47 },
  { key: 7, name: '乔木', birthday: '2001-04-30', gender: 'male', city: '北京', district: '海淀区', job: '前端', mbti: 'ENTP', bio: '白天写代码，晚上滑板。刚学会 ollie。', pexels: 34970891, tags: ['滑板', '主机游戏'], lat: 40.0025, lng: 116.32 },
];

const scores: Array<[number, number, number]> = [
  [2, 92, 3200],
  [3, 88, 8600],
  [4, 81, 5100],
  [5, 76, 6400],
  [6, 74, 2100],
  [7, 71, 9300],
];

const threads: Record<number, Array<{ from: 'peer' | 'me'; kind: 'text' | 'voice'; body?: string; duration?: number }>> = {
  2: [
    { from: 'peer', kind: 'text', body: '我可能会去山里待一整天，什么都不想。' },
    { from: 'me', kind: 'text', body: '听起来太好了，我上次去香山就迷路了 🥲' },
    { from: 'peer', kind: 'text', body: '迷路反而有意思，下次带你去一条不会迷的。' },
    { from: 'me', kind: 'text', body: '成交。' },
    { from: 'peer', kind: 'voice', duration: 8 },
  ],
  3: [{ from: 'peer', kind: 'voice', duration: 8 }],
  4: [{ from: 'peer', kind: 'text', body: '哈哈这个梗我笑了一整天' }],
  5: [{ from: 'peer', kind: 'text', body: '周末爬山那组照片我发你看' }],
  6: [{ from: 'peer', kind: 'text', body: '好呀，那就这么定了' }],
  7: [{ from: 'peer', kind: 'text', body: '你也玩滑板？我最近在学 ollie' }],
};

export async function seed(): Promise<void> {
  await ensureSchema();

  const existing = await query<{ c: number }>('select count(*)::int c from users');
  if (existing[0].c > 0) return;

  for (const u of users) {
    await query(
      `insert into users (id, phone_hash, phone_masked, nickname, birthday, gender, seeking,
                          city, district, job, mbti, bio, avatar_url, verified_at, geohash_500m)
       values ($1::uuid, decode($2,'hex'), $3, $4, $5, $6, 'all', $7, $8, $9, $10, $11, $12, now(), $13)
       on conflict (id) do nothing`,
      [
        UUID(u.key),
        hashOf(phoneOf(u.key)),
        `${phoneOf(u.key).slice(0, 3)}****${phoneOf(u.key).slice(-4)}`,
        u.name,
        u.birthday,
        u.gender,
        u.city,
        u.district,
        u.job,
        u.mbti,
        u.bio,
        photo(u.pexels),
        encodeGeohash(u.lat, u.lng),
      ],
    );
    for (const tag of u.tags) {
      await query('insert into user_interests (user_id, tag) values ($1::uuid,$2) on conflict do nothing', [UUID(u.key), tag]);
    }
    await query('insert into user_prefs (user_id) values ($1::uuid) on conflict do nothing', [UUID(u.key)]);
  }

  // 推荐服务产出的同频度 / 距离，只对「我」这个观察者有意义
  for (const [peerKey, score, distance] of scores) {
    await query(
      'insert into feed_scores (user_id, peer_id, score, distance_m) values ($1::uuid,$2::uuid,$3,$4)',
      [UUID(1), UUID(peerKey), score, distance],
    );
    await query(
      'insert into feed_scores (user_id, peer_id, score, distance_m) values ($1::uuid,$2::uuid,$3,$4)',
      [UUID(peerKey), UUID(1), score, distance],
    );
  }

  // 4 个人喜欢过我（其中 2 个非会员看不到身份，由 API 决定，不在库里特殊处理）
  for (const from of [2, 3, 5, 6]) {
    await query('insert into likes (from_user, to_user, kind) values ($1::uuid,$2::uuid,$3) on conflict do nothing', [
      UUID(from),
      UUID(1),
      from === 3 ? 'super' : 'like',
    ]);
  }

  // 6 个会话 + 消息
  for (const [peerKey, thread] of Object.entries(threads)) {
    const key = Number(peerKey);
    const a = UUID(Math.min(1, key));
    const b = UUID(Math.max(1, key));
    const match = await query<{ id: string }>(
      `insert into matches (user_a, user_b) values ($1::uuid,$2::uuid)
       on conflict (user_a, user_b) do update set last_message_at = matches.last_message_at
       returning id`,
      [a, b],
    );
    const matchId = match[0].id;
    for (const message of thread) {
      await query(
        `insert into messages (match_id, sender_id, kind, body, media_url, duration_s, review_state, read_at)
         values ($1::uuid,$2::uuid,$3,$4,$5,$6,'approved', now())`,
        [
          matchId,
          UUID(message.from === 'me' ? 1 : key),
          message.kind,
          message.body ?? null,
          message.kind === 'voice' ? 'https://cdn.tongpin.app/voice/demo.m4a' : null,
          message.duration ?? null,
        ],
      );
    }
  }

  console.log('seeded', users.length, 'users');
}

await seed();
