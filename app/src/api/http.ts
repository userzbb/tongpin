import type { Photo, User, ChatMessage, Conversation, ReceivedLike, Me, Prefs, Consents, FeedPage } from './types';
import type { Api } from './contract';

type RawUser = Omit<User, 'photo'> & { photo: string | null };
type RawMe = Omit<Me, 'photo'> & { photo: string | null };
type RawMessage = Omit<ChatMessage, 'kind'> & { kind: string };
type RawConversation = Omit<Conversation, 'user' | 'lastMessage'> & {
  user: RawUser;
  lastMessage: RawMessage | null;
};

const photoOf = (url: string | null): Photo | undefined => (url ? { uri: url } : undefined);
const toUser = (raw: RawUser): User => ({ ...raw, photo: photoOf(raw.photo) });
const toMe = (raw: RawMe): Me => ({ ...raw, photo: photoOf(raw.photo) });
const toMessage = (raw: RawMessage): ChatMessage => ({ ...raw, kind: raw.kind === 'voice' ? 'voice' : 'text' });

export class HttpError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

/** 与 mock 实现同一接口；页面不知道数据来自哪。 */
export function createHttpApi(baseUrl: string): Api {
  let token: string | null = null;

  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(init.headers ?? {}),
      },
    });
    if (res.status === 204) return undefined as T;
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const code = typeof body === 'object' && body && 'code' in body ? String(body.code) : `HTTP_${res.status}`;
      const message = typeof body === 'object' && body && 'message' in body ? String(body.message) : '请求失败';
      throw new HttpError(code, message);
    }
    return body as T;
  }

  return {
    async requestCode(phone) {
      await request('/auth/sms/code', { method: 'POST', body: JSON.stringify({ phone }) });
    },

    async verifyCode(phone, code) {
      const res = await request<{ token: string }>('/auth/sms/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, code }),
      });
      token = res.token;
      return res;
    },

    async bootstrap() {
      const raw = await request<{
        me: RawMe;
        prefs: Prefs;
        consents: Consents;
        feed: { items: RawUser[]; nextCursor: string | null };
        likesReceived: number;
        unread: number;
      }>('/bootstrap');
      return {
        me: toMe(raw.me),
        prefs: raw.prefs,
        consents: raw.consents,
        feed: { items: raw.feed.items.map(toUser), nextCursor: raw.feed.nextCursor },
        likesReceived: raw.likesReceived,
        unread: raw.unread,
      };
    },

    async getMe() {
      return toMe(await request<RawMe>('/me'));
    },

    async updateMe(patch) {
      return toMe(await request<RawMe>('/me', { method: 'PATCH', body: JSON.stringify(patch) }));
    },

    getPrefs: () => request<Prefs>('/me/prefs'),

    savePrefs: (patch) => request<Prefs>('/me/prefs', { method: 'PATCH', body: JSON.stringify(patch) }),

    getConsents: () => request<Consents>('/me/consents'),

    acceptConsents: (payload) => request<Consents>('/me/consents', { method: 'POST', body: JSON.stringify(payload) }),

    async getFeed(cursor) {
      const raw = await request<{ items: RawUser[]; nextCursor: string | null }>(
        `/feed${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`,
      );
      return { items: raw.items.map(toUser), nextCursor: raw.nextCursor } satisfies FeedPage;
    },

    async like(userId, kind = 'like') {
      const raw = await request<{ matched: boolean; matchId: string | null; user: RawUser }>('/likes', {
        method: 'POST',
        body: JSON.stringify({ userId, kind }),
      });
      return { ...raw, user: toUser(raw.user) };
    },

    async pass(userId) {
      await request('/passes', { method: 'POST', body: JSON.stringify({ userId }) });
    },

    async getReceivedLikes() {
      const raw = await request<Array<Omit<ReceivedLike, 'user'> & { user: RawUser | null }>>('/likes/received');
      return raw.map((item) => ({ ...item, user: item.user ? toUser(item.user) : null }));
    },

    async getConversations() {
      const raw = await request<RawConversation[]>('/conversations');
      return raw.map((c) => ({
        ...c,
        user: toUser(c.user),
        lastMessage: c.lastMessage ? toMessage(c.lastMessage) : null,
      }));
    },

    async getMatch(matchId) {
      const raw = await request<{ user: RawUser; messages: RawMessage[] }>(`/matches/${matchId}`);
      return { user: toUser(raw.user), messages: raw.messages.map(toMessage) };
    },

    ensureMatch: (userId) => request<{ matchId: string }>('/matches', { method: 'POST', body: JSON.stringify({ userId }) }),

    sendMessage: (matchId, text) =>
      request<RawMessage>(`/matches/${matchId}/messages`, { method: 'POST', body: JSON.stringify({ text }) }).then(toMessage),

    async getUser(id) {
      return toUser(await request<RawUser>(`/users/${id}`));
    },

    async report(userId, reason) {
      await request('/reports', { method: 'POST', body: JSON.stringify({ userId, reason }) });
    },

    async block(userId) {
      await request('/blocks', { method: 'POST', body: JSON.stringify({ userId }) });
    },
  };
}
