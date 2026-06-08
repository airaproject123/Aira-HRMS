import { supabase } from "./supabase";

const BASE = import.meta.env.VITE_API_URL;

export class ApiError extends Error {
  constructor(public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

async function authHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export interface Envelope<T> {
  data: T;
  meta?: {
    total?: number;
    page?: number;
    pageSize?: number;
    pageCount?: number;
    [k: string]: unknown;
  };
}

/** Core fetch: injects Bearer token, returns the parsed { data, meta } envelope. */
async function request<T>(path: string, init: RequestInit = {}): Promise<Envelope<T>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
    ...(await authHeader()),
  };
  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = body?.error ?? { code: "UNKNOWN", message: res.statusText };
    throw new ApiError(err.code, err.message, err.details);
  }
  return ("data" in body ? body : { data: body }) as Envelope<T>;
}

/** Unwrapped helper (returns just the data). */
export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  return (await request<T>(path, init)).data;
}

export const apiClient = {
  get: <T>(path: string) => api<T>(path),
  /** Returns the full { data, meta } envelope — use for paginated lists. */
  page: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    api<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    api<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  del: <T>(path: string) => api<T>(path, { method: "DELETE" }),
};
