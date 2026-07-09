import type { AuthSession, AuthTokens, ColorAnalysis, LoginInput, RegisterInput, User } from '@personal-stylist/shared';
import { tokenStorage } from '@/lib/token-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

const ACCESS_KEY = 'auth_access_token';
const REFRESH_KEY = 'auth_refresh_token';

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function getTokens(): Promise<AuthTokens | null> {
  const [accessToken, refreshToken] = await Promise.all([
    tokenStorage.getItem(ACCESS_KEY),
    tokenStorage.getItem(REFRESH_KEY),
  ]);
  if (!accessToken || !refreshToken) return null;
  return { accessToken, refreshToken };
}

export async function storeTokens(tokens: AuthTokens): Promise<void> {
  await Promise.all([
    tokenStorage.setItem(ACCESS_KEY, tokens.accessToken),
    tokenStorage.setItem(REFRESH_KEY, tokens.refreshToken),
  ]);
}

export async function clearTokens(): Promise<void> {
  await Promise.all([tokenStorage.deleteItem(ACCESS_KEY), tokenStorage.deleteItem(REFRESH_KEY)]);
}

async function parseErrorBody(res: Response): Promise<{ code: string; message: string }> {
  try {
    const body = await res.json();
    return body?.error ?? { code: 'UNKNOWN_ERROR', message: res.statusText };
  } catch {
    return { code: 'UNKNOWN_ERROR', message: res.statusText };
  }
}

async function rawRequest(path: string, options: RequestInit): Promise<Response> {
  const isFormData = options.body instanceof FormData;
  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: { ...(isFormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers },
  });
}

async function refreshTokens(): Promise<AuthTokens | null> {
  const tokens = await getTokens();
  if (!tokens) return null;

  const res = await rawRequest('/api/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: tokens.refreshToken }),
  });

  if (!res.ok) {
    await clearTokens();
    return null;
  }

  const session: AuthSession = await res.json();
  await storeTokens(session.tokens);
  return session.tokens;
}

export async function apiFetch<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const tokens = await getTokens();
  const res = await rawRequest(path, {
    ...options,
    headers: {
      ...options.headers,
      ...(tokens ? { Authorization: `Bearer ${tokens.accessToken}` } : {}),
    },
  });

  if (res.status === 401 && retry && tokens) {
    const refreshed = await refreshTokens();
    if (refreshed) {
      return apiFetch<T>(path, options, false);
    }
  }

  if (!res.ok) {
    const { code, message } = await parseErrorBody(res);
    throw new ApiError(res.status, code, message);
  }

  return res.status === 204 ? (undefined as T) : res.json();
}

export const authApi = {
  async register(input: RegisterInput): Promise<AuthSession> {
    const session = await apiFetch<AuthSession>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    await storeTokens(session.tokens);
    return session;
  },

  async login(input: LoginInput): Promise<AuthSession> {
    const session = await apiFetch<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    await storeTokens(session.tokens);
    return session;
  },

  async logout(): Promise<void> {
    const tokens = await getTokens();
    if (tokens) {
      await rawRequest('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: tokens.refreshToken }),
      }).catch(() => undefined);
    }
    await clearTokens();
  },

  me(): Promise<User> {
    return apiFetch<User>('/api/users/me');
  },
};

export const colorAnalysisApi = {
  async create(clientRequestId: string, imageUri: string, mimeType: string): Promise<{ id: string; status: string }> {
    const form = new FormData();
    form.append('clientRequestId', clientRequestId);
    form.append('image', {
      uri: imageUri,
      name: `selfie.${mimeType.split('/')[1] ?? 'jpg'}`,
      type: mimeType,
    } as unknown as Blob);

    return apiFetch<{ id: string; status: string }>('/api/color-analyses', {
      method: 'POST',
      body: form,
    });
  },

  getStatus(id: string): Promise<ColorAnalysis> {
    return apiFetch<ColorAnalysis>(`/api/color-analyses/${id}/status`);
  },

  get(id: string): Promise<ColorAnalysis> {
    return apiFetch<ColorAnalysis>(`/api/color-analyses/${id}`);
  },

  list(): Promise<ColorAnalysis[]> {
    return apiFetch<ColorAnalysis[]>('/api/color-analyses');
  },
};
