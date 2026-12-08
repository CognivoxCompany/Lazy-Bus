// Minimal fetch-based API client for the LazyBus backend.
// In dev, Vite proxies /api -> http://localhost:5000 (see vite.config.js).
const API_BASE = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
const TOKEN_KEY = 'lazybus_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiRequestError extends Error {
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

export async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  // For FormData the browser sets the multipart boundary itself.
  const headers = isForm ? {} : { 'Content-Type': 'application/json' };
  const token = tokenStore.get();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body: isForm ? body : body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiRequestError('Server se connect nahi ho paya. Kya backend chal raha hai?', 0);
  }

  let json = null;
  try { json = await res.json(); } catch { /* no body */ }
  if (!res.ok || (json && json.success === false)) {
    const details = json && json.details ? Object.values(json.details).join(' ') : '';
    throw new ApiRequestError(details || (json && json.message) || `Request failed (${res.status})`, res.status, json);
  }
  return json;
}
