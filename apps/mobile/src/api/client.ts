import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveApiBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }

  // On native LAN mode, reuse the Metro host IP automatically
  if (Platform.OS !== 'web') {
    const hostUri = Constants.expoConfig?.hostUri;
    if (hostUri) {
      const host = hostUri.split(':')[0];
      if (host && host !== 'localhost' && host !== '127.0.0.1' && !host.includes('ngrok') && !host.includes('exp.direct')) {
        return `http://${host}:8000`;
      }
    }
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:8000';
    }
  }

  return 'http://localhost:8000';
}

const API_BASE_URL = resolveApiBaseUrl();

export interface HealthResponse {
  status: string;
  service: string;
  db: string;
}

export interface AuthUser {
  id: string;
  email: string;
  is_verified: boolean;
  is_lifetime_pro: boolean;
  clarity_points: number;
  streak_days: number;
  has_completed_diagnostic: boolean;
}

export interface RequestCodeResponse {
  requires_code: boolean;
  email_sent: boolean;
  access_token: string | null;
  user: AuthUser | null;
  dev_code: string | null;
}

export interface VerifyCodeResponse {
  access_token: string;
  user: AuthUser;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'bypass-tunnel-reminder': 'true',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      `Cannot reach rewire. API at ${API_BASE_URL}. Make sure FastAPI is running.`
    );
  }

  if (!response.ok) {
    let message = response.statusText || `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data?.detail === 'string') {
        message = data.detail;
      } else if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
        message = data.detail[0].msg;
      }
    } catch {
      // keep default message
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>('/health');
}

export function requestMagicCode(email: string): Promise<RequestCodeResponse> {
  return apiFetch<RequestCodeResponse>('/auth/request-code', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function verifyMagicCode(
  email: string,
  code: string
): Promise<VerifyCodeResponse> {
  return apiFetch<VerifyCodeResponse>('/auth/verify-code', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  });
}

export function fetchMe(token: string): Promise<AuthUser> {
  return apiFetch<AuthUser>('/auth/me', { method: 'GET' }, token);
}
