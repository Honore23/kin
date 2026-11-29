import { supabase } from "./supabase";

const DEFAULT_API_URL = "https://kin-x81d.onrender.com";

export const API_BASE =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) ||
  DEFAULT_API_URL;

let refreshInFlight: Promise<string | null> | null = null;
let authExpiryNotified = false;

export function apiUrl(path: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (cleanPath.startsWith("http://") || cleanPath.startsWith("https://")) {
    return cleanPath;
  }
  return `${API_BASE}${cleanPath}`;
}

async function currentAccessToken(): Promise<string | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  } catch {
    return null;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const { data, error } = await supabase.auth.refreshSession();
        if (error || !data.session?.access_token) return null;
        return data.session.access_token;
      } catch {
        return null;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

function notifySessionExpired() {
  if (authExpiryNotified || typeof window === "undefined") return;
  authExpiryNotified = true;
  window.dispatchEvent(new CustomEvent("kinn:session-expired"));
}

/**
 * Authenticated API requests get one silent Supabase refresh/retry on 401.
 * A second 401 ends the session once; other HTTP failures are left untouched.
 */
export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const url = apiUrl(path);
  const originalHeaders = new Headers(init?.headers);
  const token = await currentAccessToken();
  if (token) originalHeaders.set("Authorization", `Bearer ${token}`);
  const authenticatedRequest = originalHeaders.has("Authorization");

  const firstResponse = await fetch(url, { ...init, headers: originalHeaders });
  if (firstResponse.status !== 401 || !authenticatedRequest) {
    if (firstResponse.ok) authExpiryNotified = false;
    return firstResponse;
  }

  const refreshedToken = await refreshAccessToken();
  if (!refreshedToken) {
    notifySessionExpired();
    return firstResponse;
  }

  const retryHeaders = new Headers(init?.headers);
  retryHeaders.set("Authorization", `Bearer ${refreshedToken}`);
  const retryResponse = await fetch(url, { ...init, headers: retryHeaders });
  if (retryResponse.status === 401) notifySessionExpired();
  else if (retryResponse.ok) authExpiryNotified = false;
  return retryResponse;
}
