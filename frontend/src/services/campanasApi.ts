export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const SESSION_TOKEN_KEY = 'fpc_sepa_auth_token';

export function getStoredAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getStoredAuthToken();
  const headers = new Headers(init.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return fetch(url, {
    ...init,
    headers,
    credentials: 'include',
  });
}

export async function apiLoginStep1(username: string, password: string) {
  const res = await authFetch(`${API_BASE}/api/web/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const json = await res.json();
  return { ok: res.ok, status: res.status, data: json };
}

export async function apiVerifyOtpStep2(challengeId: string, otpCode: string) {
  const res = await authFetch(`${API_BASE}/api/web/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId, otpCode }),
  });
  const json = await res.json();
  if (res.ok && json.token) {
    setStoredAuthToken(json.token);
  }
  return { ok: res.ok, status: res.status, data: json };
}

export async function apiGetSession() {
  const res = await authFetch(`${API_BASE}/api/web/auth/me`);
  if (!res.ok) return null;
  return res.json();
}

export async function apiLogout() {
  try {
    await authFetch(`${API_BASE}/api/web/auth/logout`, { method: 'POST' });
  } finally {
    setStoredAuthToken(null);
  }
}

export async function apiChangePassword(currentPassword: string, newPassword: string) {
  const res = await authFetch(`${API_BASE}/api/web/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const json = await res.json();
  return { ok: res.ok, status: res.status, data: json };
}

export async function apiFetchBootstrap() {
  const res = await authFetch(`${API_BASE}/api/web/bootstrap`);
  if (res.status === 401) {
    throw new Error('UNAUTHORIZED');
  }
  return res.json();
}

export async function apiFetchEstablecimientos(region: string, provincia?: string) {
  const params = new URLSearchParams();
  params.set('region', region);
  if (provincia) params.set('provincia', provincia);
  params.set('limit', '250');
  const res = await authFetch(`${API_BASE}/api/web/establecimientos?${params.toString()}`);
  if (!res.ok) return null;
  return res.json();
}
