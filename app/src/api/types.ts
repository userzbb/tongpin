import type { ImageSourcePropType } from 'react-native';

/** 与 docs/api.md 的 DTO 一一对应；线上 photo 是 URL，本地是 require() 资源 */
export type Photo = ImageSourcePropType;

export type User = {
  id: string;
  name: string;
  age: number;
  city: string;
  district?: string;
  distanceKm?: number;
  photo?: Photo;
  bio: string;
  mbti: string;
  tags: string[];
  verified: boolean;
  photos?: string[];
  /** 服务端算好的同频度，0–100 */
  matchPct: number;
  online: boolean;
};

export type Me = {
  id: string;
  name: string;
  age: number;
  bio: string;
  tags: string[];
  city: string;
  job: string;
  mbti: string;
  photo?: Photo;
  verified: boolean;
  memberUntil: string | null;
  likesReceived: number;
  matches: number;
  visitors: number;
};

export type FeedPage = { items: User[]; nextCursor: string | null };

export type LikeResult = { matched: boolean; matchId: string | null; user: User };

export type ReceivedLike = { id: string; user: User | null; at: string; kind: 'like' | 'super'; locked: boolean };

export type ChatMessage = {
  id: string;
  matchId: string;
  mine: boolean;
  kind: 'text' | 'voice';
  text?: string;
  duration?: string;
  mediaUrl?: string;
  createdAt: string;
  status: 'sent' | 'read';
};

export type Conversation = {
  matchId: string;
  user: User;
  lastMessage: ChatMessage | null;
  unread: number;
  updatedAt: string;
};

export type Prefs = {
  gender: '男生' | '女生' | '都可以';
  ageRange: [number, number];
  distanceKm: number;
  showOnline: boolean;
  verifiedOnly: boolean;
  hideDistance: boolean;
  photoVisibility: '所有匹配' | '仅匹配对象';
  personalizedFeed: boolean;
  pushEnabled: boolean;
  sameCityOnly: boolean;
};

export type Consents = {
  privacyVersion: string;
  accepted: boolean;
  birthday: string | null;
  ageVerified: boolean;
};

export type Bootstrap = {
  me: Me;
  prefs: Prefs;
  consents: Consents;
  feed: FeedPage;
  likesReceived: number;
  unread: number;
};

export type PhotoItem = { id: string; url: string; position: number; state: string };

export type NotificationItem = {
  id: string;
  kind: 'like' | 'match' | 'message' | 'system' | 'moderation';
  title: string;
  body: string | null;
  read: boolean;
  created_at: string;
};

export type ApiError = { code: string; message: string };
