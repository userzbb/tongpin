import { photos } from '../assets';
import type { Api } from './contract';
import type {
  ChatMessage,
  NotificationItem,
  PhotoItem,
  Consents,
  Conversation,
  Me,
  Prefs,
  ReceivedLike,
  User,
} from './types';

function wait(ms = 220): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
}

function makeUsers(): Record<string, User> {
  const base = {
    city: '北京',
    verified: true,
    online: true,
  };
  return {
    'u-lin': {
      ...base,
      id: 'u-lin',
      mbti: 'INFJ',
      name: '林知夏',
      age: 26,
      city: '朝阳区',
      distanceKm: 3.2,
      photo: photos.lin,
      bio: '做品牌设计的，周末多半在山里或电影资料馆。不擅长寒暄，但话题对上能聊一整晚。',
      tags: ['咖啡探店', '独立电影', '徒步'],
      matchPct: 92,
    },
    'u-su': {
      ...base,
      id: 'u-su',
      mbti: 'ENFP',
      name: '苏晚',
      age: 24,
      city: '海淀区',
      distanceKm: 8.6,
      photo: photos.su,
      bio: '在读研三，摄影是唯一的解压方式。喜欢在陌生城市走一整天。',
      tags: ['爵士乐', '摄影', '猫奴'],
      matchPct: 88,
    },
    'u-zhou': {
      ...base,
      id: 'u-zhou',
      mbti: 'ISFP',
      name: '周予安',
      age: 29,
      city: '东城区',
      distanceKm: 5.1,
      photo: photos.zhou,
      bio: '做饭好吃到被朋友白嫖。理想周末是山上搭帐篷，晚上煮一锅热的。',
      tags: ['做饭', '露营', '剧本杀'],
      matchPct: 81,
      online: false,
    },
    'u-chen': {
      ...base,
      id: 'u-chen',
      mbti: 'ISTJ',
      name: '陈屿',
      age: 31,
      city: '西城区',
      distanceKm: 6.4,
      photo: photos.chen,
      bio: '爬过十几座山，最想再去一次梅里。工作日是普通上班族。',
      tags: ['徒步', '摄影'],
      matchPct: 76,
    },
    'u-li': {
      ...base,
      id: 'u-li',
      mbti: 'ESFJ',
      name: '黎莓',
      age: 27,
      city: '朝阳区',
      distanceKm: 2.1,
      photo: photos.li,
      bio: '开花店的，猫派，最近在学手冲。',
      tags: ['咖啡探店', '猫奴'],
      matchPct: 74,
    },
    'u-qiao': {
      ...base,
      id: 'u-qiao',
      mbti: 'ENTP',
      name: '乔木',
      age: 25,
      city: '海淀区',
      distanceKm: 9.3,
      photo: photos.qiao,
      bio: '白天写代码，晚上滑板。刚学会 ollie。',
      tags: ['滑板', '主机游戏'],
      matchPct: 71,
    },
  };
}

const seedThread = (matchId: string): ChatMessage[] => [
  { id: 'm1', matchId, mine: false, kind: 'text', text: '我可能会去山里待一整天，什么都不想。', createdAt: '14:02', status: 'read' },
  { id: 'm2', matchId, mine: true, kind: 'text', text: '听起来太好了，我上次去香山就迷路了 🥲', createdAt: '14:04', status: 'read' },
  { id: 'm3', matchId, mine: false, kind: 'text', text: '迷路反而有意思，下次带你去一条不会迷的。', createdAt: '14:07', status: 'read' },
  { id: 'm4', matchId, mine: true, kind: 'text', text: '成交。', createdAt: '14:09', status: 'read' },
  { id: 'm5', matchId, mine: false, kind: 'voice', duration: '0:08', createdAt: '14:12', status: 'read' },
];

const seedMessages = (matchId: string, text: string): ChatMessage[] => [
  { id: `${matchId}-1`, matchId, mine: false, kind: 'text', text, createdAt: '昨天', status: 'read' },
];

type Store = {
  me: Me;
  prefs: Prefs;
  consents: Consents;
  users: Record<string, User>;
  liked: Set<string>;
  passed: Set<string>;
  matches: Map<string, { userId: string; messages: ChatMessage[]; unread: number }>;
};

function seed(): Store {
  const users = makeUsers();
  const matches = new Map<string, { userId: string; messages: ChatMessage[]; unread: number }>();
  matches.set('match-lin', { userId: 'u-lin', messages: seedThread('match-lin'), unread: 2 });
  matches.set('match-su', { userId: 'u-su', messages: seedMessages('match-su', '[语音] 0:08'), unread: 0 });
  matches.set('match-zhou', { userId: 'u-zhou', messages: seedMessages('match-zhou', '哈哈这个梗我笑了一整天'), unread: 0 });
  matches.set('match-chen', { userId: 'u-chen', messages: seedMessages('match-chen', '周末爬山那组照片我发你看'), unread: 0 });
  matches.set('match-li', { userId: 'u-li', messages: seedMessages('match-li', '好呀，那就这么定了'), unread: 0 });
  matches.set('match-qiao', { userId: 'u-qiao', messages: seedMessages('match-qiao', '你也玩滑板？我最近在学 ollie'), unread: 0 });

  return {
    me: {
      id: 'u-me',
      name: '段清和',
      age: 28,
      bio: '做产品的，周末在攀岩馆或者家附近的咖啡馆。想找个能一起沉默也不尴尬的人。',
      tags: ['咖啡探店', '攀岩', '独立电影'],
      city: '北京',
      job: '产品经理',
      mbti: 'INFP',
      photo: photos.me,
      verified: true,
      memberUntil: '2027-01-06',
      likesReceived: 12,
      matches: matches.size,
      visitors: 34,
    },
    prefs: {
      gender: '都可以',
      ageRange: [22, 30],
      distanceKm: 10,
      showOnline: true,
      verifiedOnly: true,
      hideDistance: false,
      photoVisibility: '仅匹配对象',
      personalizedFeed: true,
      pushEnabled: true,
      sameCityOnly: false,
    },
    consents: {
      privacyVersion: '2026-11',
      accepted: false,
      birthday: null,
      ageVerified: false,
    },
    users,
    liked: new Set<string>(),
    passed: new Set<string>(),
    matches,
  };
}

export function createMockApi(): Api {
  const store = seed();

  const toConversation = (matchId: string): Conversation => {
    const row = store.matches.get(matchId);
    if (!row) throw new Error(`match ${matchId} not found`);
    const last = row.messages[row.messages.length - 1] ?? null;
    return {
      matchId,
      user: store.users[row.userId],
      lastMessage: last,
      unread: row.unread,
      updatedAt: last?.createdAt ?? '刚刚',
    };
  };

  const api: Api = {
    async requestCode(phone) {
      await wait(350);
      if (!/^1\d{10}$/.test(phone)) throw { code: 'BAD_PHONE', message: '手机号格式不正确' };
      return { sent: true, devCode: '123456' };
    },

    async verifyCode(_phone, code) {
      await wait(400);
      if (code !== '123456') throw { code: 'BAD_CODE', message: '验证码不正确' };
      return { isNewUser: false };
    },

    async logout() {
      await wait(80);
    },

    async deleteAccount() {
      await wait(200);
    },

    async getPhotos() {
      await wait(120);
      return [] as PhotoItem[];
    },

    async addPhoto() {
      await wait(150);
      return null;
    },

    async deletePhoto() {
      await wait(80);
    },

    async presignUpload() {
      await wait(120);
      return { key: 'mock/key.jpg', uploadUrl: 'mock', publicUrl: 'mock' };
    },

    async getNotifications() {
      await wait(140);
      return [] as NotificationItem[];
    },

    async markNotificationsRead() {
      await wait(60);
    },

    async getMember() {
      await wait(80);
      return { isMember: false, memberUntil: null };
    },

    async createOrder() {
      await wait(150);
      return { orderId: 'mock-order', amountCents: 2800, title: '同频会员 · 月卡', status: 'pending' };
    },

    async payOrder() {
      await wait(200);
      return { isMember: true, memberUntil: new Date(Date.now() + 30 * 864e5).toISOString() };
    },

    async deleteMessage() {
      await wait(80);
    },

    async clearMatch() {
      await wait(80);
    },

    async updateLocation(payload) {
      await wait(260);
      store.me = { ...store.me, city: payload.city ?? store.me.city };
      return { city: payload.city ?? store.me.city, district: payload.district ?? null, geoUpdatedAt: new Date().toISOString() };
    },

    async bootstrap() {
      await wait(280);
      return {
        me: store.me,
        prefs: store.prefs,
        consents: store.consents,
        feed: await api.getFeed(),
        likesReceived: store.me.likesReceived,
        unread: Array.from(store.matches.values()).reduce((sum, m) => sum + m.unread, 0),
      };
    },

    async getMe() {
      await wait();
      return store.me;
    },

    async updateMe(patch) {
      await wait(200);
      store.me = { ...store.me, ...patch };
      return store.me;
    },

    async getPrefs() {
      await wait(120);
      return store.prefs;
    },

    async savePrefs(patch) {
      await wait(180);
      store.prefs = { ...store.prefs, ...patch };
      return store.prefs;
    },

    async getConsents() {
      await wait(80);
      return store.consents;
    },

    async acceptConsents({ privacyVersion, birthday }) {
      await wait(200);
      const year = Number(birthday.slice(0, 4));
      const age = new Date().getFullYear() - year;
      if (!birthday || Number.isNaN(year) || age < 18) {
        throw { code: 'UNDERAGE', message: '未满 18 周岁不能注册' };
      }
      store.consents = { privacyVersion, accepted: true, birthday, ageVerified: true };
      return store.consents;
    },

    async getFeed(cursor) {
      await wait(240);
      const all = Object.values(store.users).filter(
        (u) => !store.liked.has(u.id) && !store.passed.has(u.id),
      );
      const start = cursor ? Number(cursor) : 0;
      const items = all.slice(start, start + 10);
      const next = start + 10 < all.length ? String(start + 10) : null;
      return { items, nextCursor: next };
    },

    async like(userId, kind = 'like') {
      await wait(180);
      const user = store.users[userId];
      if (!user) throw { code: 'NOT_FOUND', message: '用户不存在' };
      store.liked.add(userId);
      const existing = Array.from(store.matches.entries()).find(([, row]) => row.userId === userId);
      if (existing) return { matched: true, matchId: existing[0], user };

      // 演示规则：同频度 ≥ 85 且是 super 或 liked 即匹配
      const matched = kind === 'super' || user.matchPct >= 85;
      if (!matched) return { matched: false, matchId: null, user };

      const matchId = `match-${userId}`;
      store.matches.set(matchId, {
        userId,
        messages: [{ id: `${matchId}-0`, matchId, mine: false, kind: 'text', text: `你也喜欢${user.tags[0]}？`, createdAt: '刚刚', status: 'read' }],
        unread: 1,
      });
      store.me = { ...store.me, matches: store.matches.size };
      return { matched: true, matchId, user };
    },

    async pass(userId) {
      await wait(120);
      store.passed.add(userId);
    },

    async getReceivedLikes() {
      await wait(200);
      return [
        { id: 'rl1', user: store.users['u-lin'], at: '2 小时前', kind: 'like', locked: false },
        { id: 'rl2', user: store.users['u-su'], at: '今天 09:20', kind: 'super', locked: false },
        { id: 'rl3', user: null, at: '今天 08:40', kind: 'like', locked: true },
        { id: 'rl4', user: null, at: '昨天', kind: 'like', locked: true },
      ];
    },

    async getConversations() {
      await wait(220);
      return Array.from(store.matches.keys())
        .map(toConversation)
        .sort((a, b) => (a.matchId === 'match-lin' ? -1 : b.matchId === 'match-lin' ? 1 : 0));
    },

    async getMatch(matchId) {
      await wait(200);
      const row = store.matches.get(matchId);
      if (!row) throw { code: 'NOT_FOUND', message: '会话不存在' };
      row.unread = 0;
      return { user: store.users[row.userId], messages: row.messages };
    },

    async ensureMatch(userId) {
      await wait(160);
      const existing = Array.from(store.matches.entries()).find(([, row]) => row.userId === userId);
      if (existing) return { matchId: existing[0] };
      const user = store.users[userId];
      if (!user) throw { code: 'NOT_FOUND', message: '用户不存在' };
      const matchId = `match-${userId}`;
      store.matches.set(matchId, { userId, messages: [], unread: 0 });
      return { matchId };
    },

    async sendVoice(matchId, duration) {
      await wait(120);
      const row = store.matches.get(matchId);
      if (!row) throw { code: 'NOT_FOUND', message: '会话不存在' };
      const message: ChatMessage = {
        id: `${matchId}-${row.messages.length + 1}`,
        matchId,
        mine: true,
        kind: 'voice',
        duration: `0:${String(duration).padStart(2, '0')}`,
        createdAt: '刚刚',
        status: 'sent',
      };
      row.messages = [...row.messages, message];
      return message;
    },

    async sendMessage(matchId, text) {
      await wait(120);
      const row = store.matches.get(matchId);
      if (!row) throw { code: 'NOT_FOUND', message: '会话不存在' };
      const message: ChatMessage = {
        id: `${matchId}-${row.messages.length + 1}`,
        matchId,
        mine: true,
        kind: 'text',
        text,
        createdAt: '刚刚',
        status: 'sent',
      };
      row.messages = [...row.messages, message];
      return message;
    },

    async getUser(id) {
      await wait(150);
      const user = store.users[id];
      if (!user) throw { code: 'NOT_FOUND', message: '用户不存在' };
      return user;
    },

    async report() {
      await wait(160);
    },

    async block(userId) {
      await wait(160);
      store.passed.add(userId);
      for (const [matchId, row] of store.matches) {
        if (row.userId === userId) store.matches.delete(matchId);
      }
      store.me = { ...store.me, matches: store.matches.size };
    },
  };

  return api;
}

/** 会话列表的预览文案是展示逻辑，放这里避免每个页面重复 */
export function conversationPreview(c: Conversation): string {
  if (!c.lastMessage) return '开始聊天吧';
  if (c.lastMessage.kind === 'voice') return `[语音] ${c.lastMessage.duration ?? ''}`;
  return c.lastMessage.text ?? '';
}

