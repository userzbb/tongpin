import { Platform } from 'react-native';

/** 与设计稿 exports/tokens.css 一一对应 */
export const colors = {
  page: '#FFFFFF',
  surface: '#F7F7FA',
  ink: '#14141B',
  ink2: '#5F5F6D',
  ink3: '#6C6C77',
  line: '#ECECF2',
  primary: '#FF3D68',
  primaryDeep: '#C81C41',
  primarySoft: '#FFEDF1',
  accent: '#6C4CF1',
  accentSoft: '#F2EEFF',
  gold: '#FFB020',
  goldSoft: '#FFF6E5',
  success: '#12B76A',
  successSoft: '#E9F8F1',
  danger: '#B42318',
  onPrimary: '#FFFFFF',
} as const;

/** Theme/Dark —— 换一份色值即可整屏切换 */
export const darkColors = {
  ...colors,
  page: '#101014',
  surface: '#1A1A21',
  ink: '#F5F5F7',
  ink2: '#A5A5B4',
  ink3: '#9A9AAB',
  line: '#2A2A34',
  primarySoft: '#3A1E27',
  accentSoft: '#241E3D',
} as const;

export const radius = { chip: 14, card: 22, button: 27 } as const;

export const type = {
  h1: 27,
  h2: 20,
  body: 15,
  small: 12,
  micro: 10,
} as const;

/** 中文：安卓用系统思源黑体，iOS 用苹方 */
export const fontFamily = Platform.select({ android: 'sans-serif', default: 'System' });

export const gradients = {
  brand: ['#FF6B86', '#FF3D68'] as [string, string],
  hero: ['#FF7A93', '#FF3D68', '#6C4CF1'] as [string, string, string],
  member: ['#2A2440', '#4B2A5E', '#7A3057'] as [string, string, string],
  portrait: ['#F8CBA8', '#EBA39B', '#C4869E'] as [string, string, string],
  portraitViolet: ['#C3B5FD', '#6C4CF1'] as [string, string],
  portraitGreen: ['#B7E4C7', '#4FA97C'] as [string, string],
  scrim: ['transparent', '#000000A8'] as [string, string],
} as const;

export const shadow = {
  card: {
    shadowColor: '#14141B',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  primary: {
    shadowColor: '#FF3D68',
    shadowOpacity: 0.3,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
} as const;
