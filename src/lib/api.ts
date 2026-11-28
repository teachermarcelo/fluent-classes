import type { DashboardPayload } from '../types/lms';

const TOKEN_STORAGE_KEY = 'fluent_immersion_session_token';
const DASHBOARD_CACHE_KEY = 'fluent_immersion_cached_dashboard';
const LAST_ROUTE_KEY = 'fluent_immersion_last_route';
const VIEW_AS_STUDENT_KEY = 'fluent_immersion_view_as_student';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export function getCachedDashboard(): DashboardPayload | null {
  try {
    const raw = localStorage.getItem(DASHBOARD_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DashboardPayload;
    return parsed && parsed.profile ? parsed : null;
  } catch {
    return null;
  }
}

export function setCachedDashboard(dashboard: DashboardPayload | null) {
  try {
    if (dashboard) {
      localStorage.setItem(DASHBOARD_CACHE_KEY, JSON.stringify(dashboard));
    } else {
      localStorage.removeItem(DASHBOARD_CACHE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getSavedLastRoute(): string | null {
  try {
    const val = localStorage.getItem(LAST_ROUTE_KEY);
    return val && val.startsWith('/') ? val : null;
  } catch {
    return null;
  }
}

export function setSavedLastRoute(route: string | null) {
  try {
    if (route && route.startsWith('/')) {
      localStorage.setItem(LAST_ROUTE_KEY, route);
    } else {
      localStorage.removeItem(LAST_ROUTE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredViewAsStudent(): { active: boolean; subscribed: boolean } {
  try {
    const raw = localStorage.getItem(VIEW_AS_STUDENT_KEY);
    if (!raw) return { active: false, subscribed: false };
    const parsed = JSON.parse(raw) as { active?: boolean; subscribed?: boolean };
    return { active: Boolean(parsed.active), subscribed: Boolean(parsed.subscribed) };
  } catch {
    return { active: false, subscribed: false };
  }
}

export function setStoredViewAsStudent(active: boolean, subscribed: boolean) {
  try {
    if (active) {
      localStorage.setItem(VIEW_AS_STUDENT_KEY, JSON.stringify({ active: true, subscribed }));
    } else {
      localStorage.removeItem(VIEW_AS_STUDENT_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<T> {
  const token = options.token !== undefined ? options.token : getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      (data as { error?: string }).error || `Erro na requisição (${res.status})`,
      res.status
    );
  }
  return data as T;
}

