const BASE_URL = (import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'risova_access_token';

export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const setToken = token => token ? sessionStorage.setItem(TOKEN_KEY, token) : sessionStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(message, status) { super(message); this.name = 'ApiError'; this.status = status; }
}

export async function request(path, { method = 'GET', body, signal, authenticated = true } = {}) {
  const token = authenticated ? getToken() : null;
  const multipart = typeof FormData !== 'undefined' && body instanceof FormData;
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method, signal,
      headers: { ...(body && !multipart ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? (multipart ? body : JSON.stringify(body)) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Không kết nối được máy chủ API. Kiểm tra BE và cấu hình kết nối.', 0);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.status === 'error') {
    if (response.status === 401 && token && token === getToken()) {
      setToken(null);
      window.dispatchEvent(new Event('risova:session-expired'));
    }
    throw new ApiError(payload?.message || `Yêu cầu API thất bại (${response.status})`, response.status);
  }
  return payload?.data ?? null;
}

export async function listAll(path, signal) {
  const separator = path.includes('?') ? '&' : '?';
  const first = await request(`${path}${separator}page=1&limit=100`, { signal });
  if (Array.isArray(first)) return first;
  if (!Array.isArray(first?.items)) throw new ApiError('Dữ liệu danh sách từ API không hợp lệ.', 502);
  const items = [...first.items];
  for (let page = 2; page <= (first.pagination?.totalPages || 1); page++) {
    const result = await request(`${path}${separator}page=${page}&limit=100`, { signal });
    items.push(...result.items);
  }
  return items;
}

export const authApi = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email: email.trim().toLowerCase(), password }, authenticated: false }),
  forgotPassword: email => request('/auth/forgot-password', { method: 'POST', body: { email: email.trim().toLowerCase() }, authenticated: false }),
  verifyOtp: (email, otp) => request('/auth/verify-otp', { method: 'POST', body: { email, otp }, authenticated: false }),
  resetPassword: (resetToken, newPassword) => request('/auth/reset-password', { method: 'POST', body: { resetToken, newPassword }, authenticated: false }),
  changePassword: (oldPassword, newPassword) => request('/users/me/password', { method: 'PATCH', body: { oldPassword, newPassword } }),
};
