import AsyncStorage from '@react-native-async-storage/async-storage';

export type TokenPair = { accessToken: string; refreshToken: string };

const KEY = 'tongpin.auth.v1';

let cache: TokenPair | null = null;
let loaded = false;

export async function loadTokens(): Promise<TokenPair | null> {
  if (loaded) return cache;
  const raw = await AsyncStorage.getItem(KEY);
  try {
    cache = raw ? (JSON.parse(raw) as TokenPair) : null;
  } catch {
    cache = null;
  }
  loaded = true;
  return cache;
}

export async function saveTokens(pair: TokenPair): Promise<void> {
  cache = pair;
  loaded = true;
  await AsyncStorage.setItem(KEY, JSON.stringify(pair));
}

export async function clearTokens(): Promise<void> {
  cache = null;
  loaded = true;
  await AsyncStorage.removeItem(KEY);
}

export async function accessTokenValue(): Promise<string | null> {
  return (await loadTokens())?.accessToken ?? null;
}

export async function refreshTokenValue(): Promise<string | null> {
  return (await loadTokens())?.refreshToken ?? null;
}
