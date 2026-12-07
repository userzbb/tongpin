import type {
  ApiError,
  Bootstrap,
  ChatMessage,
  Consents,
  Conversation,
  FeedPage,
  LikeResult,
  Me,
  NotificationItem,
  PhotoItem,
  Prefs,
  ReceivedLike,
  User,
} from './types';

export type { ApiError };

/**
 * 15 个端点 + 1 条 WS（WS 未实现，聊天用轮询替身在 mock 里省掉）。
 * 换真后端时只实现这个接口，页面不用改。
 */
export interface Api {
  /** 1. POST /auth/sms/code —— 开发环境会带回 devCode */
  requestCode(phone: string): Promise<{ sent: boolean; devCode?: string }>;
  /** 2. POST /auth/sms/verify —— 内部保存 access/refresh token */
  verifyCode(phone: string, code: string): Promise<{ isNewUser: boolean }>;
  /** POST /auth/logout */
  logout(): Promise<void>;
  /** 3. GET /bootstrap —— 冷启动合并请求 */
  bootstrap(): Promise<Bootstrap>;
  /** 4. GET /me */
  getMe(): Promise<Me>;
  /** 5. PATCH /me */
  updateMe(patch: Partial<Pick<Me, 'name' | 'bio' | 'tags' | 'job' | 'mbti'>>): Promise<Me>;
  /** 6. GET /me/prefs */
  getPrefs(): Promise<Prefs>;
  /** 7. PATCH /me/prefs */
  savePrefs(patch: Partial<Prefs>): Promise<Prefs>;
  /** 8. GET /me/consents */
  getConsents(): Promise<Consents>;
  /** 9. POST /me/consents —— 隐私政策同意 + 生日（18+ 校验） */
  acceptConsents(payload: { privacyVersion: string; birthday: string }): Promise<Consents>;
  /** 10. GET /feed?cursor */
  getFeed(cursor?: string | null): Promise<FeedPage>;
  /** 11. POST /likes —— 响应自带匹配结果 */
  like(userId: string, kind?: 'like' | 'super'): Promise<LikeResult>;
  /** 12. POST /passes */
  pass(userId: string): Promise<void>;
  /** 13. GET /likes/received */
  getReceivedLikes(): Promise<ReceivedLike[]>;
  /** 14. GET /conversations */
  getConversations(): Promise<Conversation[]>;
  /** 15. GET /matches/:id —— 一次拿到对方资料 + 消息，省一次请求 */
  getMatch(matchId: string): Promise<{ user: User; messages: ChatMessage[] }>;
  /** POST /matches —— 从主页发起聊天：已存在就返回，否则建一个 */
  ensureMatch(userId: string): Promise<{ matchId: string }>;
  /** 16. POST /matches/:id/messages */
  sendMessage(matchId: string, text: string): Promise<ChatMessage>;
  /** POST /matches/:id/messages { kind: voice } */
  sendVoice(matchId: string, mediaKey: string, duration: number): Promise<ChatMessage>;
  /** 17. GET /users/:id */
  getUser(id: string): Promise<User>;
  /** 18. POST /reports */
  report(userId: string, reason: string): Promise<void>;
  /** 19. POST /blocks */
  block(userId: string): Promise<void>;
  /** 20. POST /me/delete —— 注销账号，服务端擦除资料并吊销所有会话 */
  deleteAccount(): Promise<void>;
  /** 22. 照片：预签名上传后登记 */
  getPhotos(): Promise<PhotoItem[]>;
  addPhoto(key: string): Promise<PhotoItem | null>;
  deletePhoto(id: string): Promise<void>;
  /** 23. 预签名上传 */
  presignUpload(contentType: string): Promise<{ key: string; uploadUrl: string; publicUrl: string }>;
  /** 24. 通知 */
  getNotifications(): Promise<NotificationItem[]>;
  markNotificationsRead(): Promise<void>;
  /** 25. 会员 */
  getMember(): Promise<{ isMember: boolean; memberUntil: string | null }>;
  createOrder(sku: 'member_month' | 'member_year'): Promise<{ orderId: string; amountCents: number; title: string; status: string }>;
  payOrder(orderId: string): Promise<{ isMember: boolean; memberUntil: string | null }>;
  /** 26. 消息删除 / 会话清空 */
  deleteMessage(id: string): Promise<void>;
  clearMatch(matchId: string): Promise<void>;
  /** 21. POST /me/location —— 经纬度只用于算网格，服务端不落库 */
  updateLocation(payload: { lat: number; lng: number; city?: string; district?: string }): Promise<{
    city: string | null;
    district: string | null;
    geoUpdatedAt: string | null;
  }>;
}
