import { createMockApi } from './mock';
import { createHttpApi } from './http';

export type { Api } from './contract';
export type * from './types';
export { useAction, useResource, useRefreshOnFocus, errorMessage } from './hooks';
export { conversationPreview } from './mock';

/**
 * 唯一的后端入口。
 * 接真服务：把 createMockApi() 换成 createHttpApi({ baseUrl }) 即可，页面不动。
 */
const baseUrl = process.env.EXPO_PUBLIC_API_BASE;

/** 设了 EXPO_PUBLIC_API_BASE 就连真服务，否则用内存 mock */
export const api = baseUrl ? createHttpApi(baseUrl) : createMockApi();
export const apiTarget = baseUrl ? `http ${baseUrl}` : 'mock';

/** 实时通道地址；mock 模式为 null（不连） */
export const realtimeUrl = baseUrl ? `${new URL(baseUrl).origin.replace(/^http/, 'ws')}/ws` : null;
