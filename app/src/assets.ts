import type { Photo } from './api/types';

/**
 * 本地演示用照片（Pexels License：免费商用、无需署名）。
 * 线上换成 GET /users/:id 返回的 CDN URL，这里只保留 require 映射。
 */
export const photos: Record<string, Photo> = {
  me: require('../assets/avatars/me.jpg'),
  lin: require('../assets/avatars/lin-zhixia.jpg'),
  su: require('../assets/avatars/su-wan.jpg'),
  zhou: require('../assets/avatars/zhou-yuan.jpg'),
  chen: require('../assets/avatars/chen-yu.jpg'),
  li: require('../assets/avatars/li-mei.jpg'),
  qiao: require('../assets/avatars/qiao-mu.jpg'),
};

/** 图库来源，保留以便替换/追溯授权 */
export const photoCredits: Record<string, string> = {
  me: 'https://www.pexels.com/photo/40268639/',
  lin: 'https://www.pexels.com/photo/1066134/',
  su: 'https://www.pexels.com/photo/25471966/',
  zhou: 'https://www.pexels.com/photo/35514244/',
  chen: 'https://www.pexels.com/photo/31268614/',
  li: 'https://www.pexels.com/photo/7626623/',
  qiao: 'https://www.pexels.com/photo/34970891/',
};
