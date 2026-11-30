import { request } from '../services/api';

export async function readEquipmentImage(file) {
  if (!file) return Promise.resolve('');
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
    return Promise.reject(new Error('Chọn ảnh PNG, JPEG, WebP hoặc GIF.'));
  }
  if (file.size > 5 * 1024 * 1024) throw new Error('Ảnh phải nhỏ hơn 5 MB.');
  const body = new FormData(); body.append('file', file);
  const result = await request('/uploads', {method: 'POST', body});
  return result.url;
}

