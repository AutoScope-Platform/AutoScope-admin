/**
 * Talks to the AutoScope API. Adds the signed-in staff member's token, renews it once when it
 * has expired, and turns the API's error body ({ error: { code, message } }) into an ApiError
 * with a message staff can read.
 */
import { clearTokens, readTokens, saveTokens } from './session.js';

const BASE = `${(import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')}/api/v1`;

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let onSignedOut = () => {};
/** Called when the session can no longer be renewed, so the app can return to sign-in. */
export function setSignedOutHandler(fn) {
  onSignedOut = fn;
}

let refreshing = null;
async function renew() {
  const tokens = readTokens();
  if (!tokens?.refresh) return false;
  refreshing ??= fetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: tokens.refresh }),
  })
    .then(async (res) => {
      if (!res.ok) return false;
      const body = await res.json();
      saveTokens({ access: body.access_token, refresh: body.refresh_token }, tokens.remember);
      return true;
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

function messageFor(status, body) {
  const fromApi = body?.error?.message;
  if (fromApi) return fromApi;
  if (status === 403) return 'Your staff role can’t do this.';
  if (status === 404) return 'This item no longer exists.';
  if (status === 429) return 'Too many tries. Wait a minute and try again.';
  if (status >= 500) return 'The server had a problem. Try again in a moment.';
  return 'Something went wrong. Try again.';
}

/**
 * request('/admin/kyc', { query: { status: 'pending' } })
 * request('/admin/kyc/1/decision', { method: 'POST', body: { approve: true } })
 */
export async function request(path, { method = 'GET', query, body, auth = true, raw = false, retried = false } = {}) {
  const url = new URL(`${BASE}${path}`, window.location.origin);
  for (const [k, v] of Object.entries(query || {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  }
  const headers = { Accept: raw ? '*/*' : 'application/json' };
  // A FormData body (file upload) sets its own multipart Content-Type.
  const form = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !form) headers['Content-Type'] = 'application/json';
  const tokens = auth ? readTokens() : null;
  if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;

  let res;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : form ? body : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'offline', 'Can’t reach the server. Check your connection and try again.');
  }

  if (res.status === 401 && auth && !retried) {
    if (await renew()) return request(path, { method, query, body, auth, raw, retried: true });
    clearTokens();
    onSignedOut();
    throw new ApiError(401, 'signed_out', 'Your session has ended. Sign in again.');
  }
  if (raw && res.ok) return res;
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) throw new ApiError(res.status, data?.error?.code || 'error', messageFor(res.status, data));
  return data;
}

export const api = {
  get: (path, query) => request(path, { query }),
  post: (path, body = {}) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  del: (path) => request(path, { method: 'DELETE' }),
};
