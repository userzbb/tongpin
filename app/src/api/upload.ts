import { api } from './index';
import type { PhotoItem } from './types';

/**
 * 相册/相机选完图之后的完整链路：
 *   presign → PUT 二进制 → 登记（触发图片审核）
 * 图片本身不经过应用服务器，只经过一次签名校验。
 */
export async function uploadPhoto(localUri: string, mimeType = 'image/jpeg'): Promise<PhotoItem | null> {
  const presigned = await api.presignUpload(mimeType);

  const blob = await fetch(localUri).then((res) => res.blob());
  const put = await fetch(presigned.uploadUrl, {
    method: 'PUT',
    headers: { 'content-type': mimeType },
    body: blob,
  });
  if (!put.ok) throw new Error(`上传失败（${put.status}）`);

  return api.addPhoto(presigned.key);
}

/** 语音同理，只是 contentType 不同 */
export async function uploadVoice(localUri: string): Promise<string> {
  const presigned = await api.presignUpload('audio/m4a');
  const blob = await fetch(localUri).then((res) => res.blob());
  const put = await fetch(presigned.uploadUrl, {
    method: 'PUT',
    headers: { 'content-type': 'audio/m4a' },
    body: blob,
  });
  if (!put.ok) throw new Error(`上传失败（${put.status}）`);
  return presigned.key;
}
