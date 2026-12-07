import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 对象存储抽象。
 * 开发用本地磁盘驱动（真实落文件、真实签名 URL），线上换 S3/OSS 只实现同一个接口。
 */
export interface StorageDriver {
  readonly name: string;
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<{ body: Uint8Array; contentType: string } | null>;
  sign(key: string): string;
}

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.UPLOAD_DIR ?? path.resolve(here, '../.uploads');
const SECRET = process.env.UPLOAD_SECRET ?? 'dev-upload-secret-change-me';
const TTL_S = 10 * 60;

const EXT_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'audio/m4a': 'm4a',
  'audio/mp4': 'm4a',
  'audio/aac': 'aac',
};

export type PresignedUpload = { key: string; uploadUrl: string; publicUrl: string; expiresIn: number };

class LocalStorage implements StorageDriver {
  readonly name = 'local';

  async put(key: string, body: Uint8Array, contentType: string): Promise<void> {
    const file = path.join(ROOT, key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, body);
    await fs.writeFile(`${file}.ctype`, contentType, 'utf8');
  }

  async get(key: string): Promise<{ body: Uint8Array; contentType: string } | null> {
    const file = path.join(ROOT, key);
    try {
      const body = await fs.readFile(file);
      const contentType = await fs.readFile(`${file}.ctype`, 'utf8').catch(() => 'application/octet-stream');
      return { body, contentType };
    } catch {
      return null;
    }
  }

  /** token = 过期时间.HMAC(key|exp) */
  sign(key: string): string {
    const exp = Math.floor(Date.now() / 1000) + TTL_S;
    const mac = createHmac('sha256', SECRET).update(`${key}|${exp}`).digest('base64url');
    return `${exp}.${mac}`;
  }
}

/** 校验 token 与 key 是否匹配且未过期 */
export function verifyUploadToken(storage: StorageDriver, token: string, key: string): boolean {
  const [expRaw, mac] = token.split('.');
  const exp = Number(expRaw);
  if (!exp || exp * 1000 < Date.now()) return false;
  const expected = createHmac('sha256', SECRET).update(`${key}|${exp}`).digest('base64url');
  const a = Buffer.from(expected);
  const b = Buffer.from(mac ?? '');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function storage(): StorageDriver {
  const name = process.env.STORAGE_DRIVER ?? 'local';
  if (name === 'local') return new LocalStorage();
  throw new Error(`STORAGE_DRIVER=${name} 未实现：请在 server/src/media.ts 添加 S3/OSS 驱动`);
}

export function createUpload(storage: StorageDriver, userId: string, contentType: string): PresignedUpload {
  const ext = EXT_BY_TYPE[contentType];
  if (!ext) throw Object.assign(new Error('不支持的文件类型'), { code: 'BAD_REQUEST' });
  const key = `${userId}/${randomUUID()}.${ext}`;
  return {
    key,
    uploadUrl: `/v1/uploads/put?key=${encodeURIComponent(key)}&token=${storage.sign(key)}`,
    publicUrl: `/files/${key}`,
    expiresIn: TTL_S,
  };
}

export const uploadRoot = ROOT;
