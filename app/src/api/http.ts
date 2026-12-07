import type { Photo, User, ChatMessage, Conversation, ReceivedLike, Me, Prefs, Consents, FeedPage, NotificationItem, PhotoItem } from './types';
import { clearTokens, loadTokens, refreshTokenValue, saveTokens, type TokenPair } from './tokens';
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
  const ORIGIN = new URL(baseUrl).origin;
  let refreshing: Promise<TokenPair | null> | null = null;

  async function send<T>(path: string, init: RequestInit, accessToken: string | null): Promise<{ status: number; body: unknown }> {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'content-type': 'application/json',
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
        ...(init.headers ?? {}),
      },
    });
    if (res.status === 204) return { status: 204, body: null };
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
  }

  /** 401 时用 refreshToken 换一次新 token 并重放 */
  async function refreshOnce(): Promise<TokenPair | null> {
    refreshing ??= (async () => {
      const refreshToken = await refreshTokenValue();
      if (!refreshToken) return null;
      const { status, body } = await send<{ accessToken: string; refreshToken: string }>(
        '/auth/refresh',
        { method: 'POST', body: JSON.stringify({ refreshToken }) },
        null,
      );
      if (status !== 200) {
        await clearTokens();
        return null;
      }
      const pair = body as TokenPair;
      await saveTokens(pair);
      return pair;
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const tokens = await loadTokens();
    let { status, body } = await send<T>(path, init, tokens?.accessToken ?? null);

    if (status === 401 && tokens?.refreshToken) {
      const fresh = await refreshOnce();
      if (fresh) ({ status, body } = await send<T>(path, init, fresh.accessToken));
    }

    if (status < 200 || status >= 300) {
      const code = typeof body === 'object' && body && 'code' in body ? String(body.code) : `HTTP_${status}`;
      const message = typeof body === 'object' && body && 'message' in body ? String(body.message) : '请求失败';
      if (status === 401) await clearTokens();
      throw new HttpError(code, message);
    }
    return body as T;
  }

  return {
    async requestCode(phone) {
      return request<{ sent: boolean; devCode?: string }>('/auth/sms/code', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
    },

    async verifyCode(phone, code) {
      const res = await request<{ accessToken: string; refreshToken: string; isNewUser: boolean }>('/auth/sms/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, code }),
      });
      await saveTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
      return { isNewUser: res.isNewUser };
    },

    async logout() {
      const refreshToken = await refreshTokenValue();
      if (refreshToken) {
        await send('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) }, null);
      }
      await clearTokens();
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

    sendVoice: (matchId, mediaKey, duration) =>
      request<RawMessage>(`/matches/${matchId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ kind: 'voice', mediaKey, duration }),
      }).then(toMessage),

    async getUser(id) {
      return toUser(await request<RawUser>(`/users/${id}`));
    },

    async report(userId, reason) {
      await request('/reports', { method: 'POST', body: JSON.stringify({ userId, reason }) });
    },

    async block(userId) {
      await request('/blocks', { method: 'POST', body: JSON.stringify({ userId }) });
    },

    async deleteAccount() {
      await request('/me/delete', { method: 'POST', body: JSON.stringify({ confirm: true }) });
      await clearTokens();
    },

    updateLocation: (payload) => request('/me/location', { method: 'POST', body: JSON.stringify(payload) }),

    getPhotos: async () => {
      const rows = await request<PhotoItem[]>('/me/photos');
      return rows.map((row) => ({ ...row, url: row.url.startsWith('http') ? row.url : `${ORIGIN}${row.url}` }));
    },

    addPhoto: async (key) => {
      const row = await request<PhotoItem | null>('/me/photos', { method: 'POST', body: JSON.stringify({ key }) });
      return row ? { ...row, url: row.url.startsWith('http') ? row.url : `${ORIGIN}${row.url}` } : null;
    },

    deletePhoto: async (id) => {
      await request(`/me/photos/${id}`, { method: 'DELETE' });
    },

    presignUpload: (contentType) => request('/uploads/presign', { method: 'POST', body: JSON.stringify({ contentType }) }),

    getNotifications: () => request<NotificationItem[]>('/notifications'),

    markNotificationsRead: async () => {
      await request('/notifications/read', { method: 'POST' });
    },

    getMember: () => request('/me/member'),

    createOrder: (sku) => request('/orders', { method: 'POST', body: JSON.stringify({ sku }) }),

    payOrder: (orderId) => request(`/orders/${orderId}/pay`, { method: 'POST' }),

    deleteMessage: async (id) => {
      await request(`/messages/${id}`, { method: 'DELETE' });
    },

    clearMatch: async (matchId) => {
      await request(`/matches/${matchId}/clear`, { method: 'POST' });
    },
  };
}
