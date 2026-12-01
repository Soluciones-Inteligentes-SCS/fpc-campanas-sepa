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
    body: JSON.stringify({ identifier: username, username, password }),
  });
  const json = await res.json();
  return { ok: res.ok, status: res.status, data: json };
}

export async function apiVerifyOtpStep2(challengeId: string, otpCode: string) {
  const res = await authFetch(`${API_BASE}/api/web/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId, otp: otpCode, otpCode }),
  });
  const json = await res.json();
  const token = json.token || json.accessToken;
  if (res.ok && token) {
    setStoredAuthToken(token);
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

export async function apiGetSetupInfo(token: string) {
  const res = await authFetch(
    `${API_BASE}/api/web/auth/setup-info?token=${encodeURIComponent(token)}`
  );
  const json = await res.json();
  return { ok: res.ok, status: res.status, data: json };
}

export async function apiCompleteSetupPassword(
  token: string,
  email: string,
  newPassword: string
) {
  const res = await authFetch(`${API_BASE}/api/web/auth/setup-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, email, newPassword }),
  });
  const json = await res.json();
  const jwt = json.token || json.accessToken;
  if (res.ok && jwt) {
    setStoredAuthToken(jwt);
  }
  return { ok: res.ok, status: res.status, data: json };
}

export async function apiForgotPasswordRequest(email: string) {
  const res = await authFetch(`${API_BASE}/api/web/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const json = await res.json();
  return { ok: res.ok, status: res.status, data: json };
}

export async function apiResetPasswordConfirm(
  challengeId: string,
  otpCode: string,
  newPassword: string
) {
  const res = await authFetch(`${API_BASE}/api/web/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId, otp: otpCode, otpCode, newPassword }),
  });
  const json = await res.json();
  return { ok: res.ok, status: res.status, data: json };
}

export async function apiRegenerateUserInvite(userId: string) {
  const res = await authFetch(
    `${API_BASE}/api/web/catalogos/usuarios/${userId}/invite`,
    {
      method: 'POST',
    }
  );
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
