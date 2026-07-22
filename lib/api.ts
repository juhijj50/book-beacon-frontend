/**
 * Tiny API client over fetch.
 *
 * All HTTP goes through Next's /api/* rewrite (configured in next.config.ts),
 * so the frontend never names the backend host directly. WebSockets bypass
 * the rewrite — use {@link wsUrl} for the clerk endpoint instead.
 */

const TOKEN_KEY = "bookbeacon.token";

export type User = {
  id: string;
  email: string;
  name: string;
};

export class ApiError extends Error {
  status: number;
  detail: unknown;
  constructor(status: number, detail: unknown, message: string) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

// --- token storage (SSR-safe) ---

export const tokenStore = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(TOKEN_KEY);
  },
  set(token: string): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(TOKEN_KEY, token);
  },
  clear(): void {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(TOKEN_KEY);
  },
};

// --- request helpers ---

type RequestInitJSON = Omit<RequestInit, "body"> & {
  json?: unknown;
  body?: BodyInit;
};

async function request<T>(path: string, init: RequestInitJSON = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = tokenStore.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let body: BodyInit | undefined;
  if (init.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  } else if (init.body !== undefined) {
    body = init.body as BodyInit;
  }

  const res = await fetch(`/api${path}`, { ...init, headers, body });

  if (!res.ok) {
    let detail: unknown = null;
    try {
      detail = await res.json();
    } catch {
      detail = await res.text().catch(() => null);
    }
    const message =
      (typeof detail === "object" && detail !== null && "detail" in detail
        ? String((detail as { detail: unknown }).detail)
        : null) ?? `Request failed (${res.status})`;
    throw new ApiError(res.status, detail, message);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// --- public API surface ---

export const api = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, json?: unknown) => request<T>(path, { method: "POST", json }),
  patch: <T>(path: string, json?: unknown) => request<T>(path, { method: "PATCH", json }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),

  /** POST application/x-www-form-urlencoded — required by the OAuth2 login route. */
  postForm: <T>(path: string, fields: Record<string, string>) => {
    const body = new URLSearchParams(fields);
    return request<T>(path, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
  },

  /** POST multipart/form-data — used for the cover-image identify endpoint. */
  postMultipart: <T>(path: string, formData: FormData) =>
    request<T>(path, { method: "POST", body: formData }),
};

// --- WebSocket URL (rewrites don't proxy WS, so we go direct) ---

/**
 * Build a WebSocket URL for the backend. The path is appended to
 * NEXT_PUBLIC_WS_URL (e.g. ws://localhost:8000), and the current auth token
 * is added as a `?token=` query param.
 */
export function wsUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";
  const token = tokenStore.get();
  const url = new URL(path.replace(/^\//, ""), base.endsWith("/") ? base : base + "/");
  if (token) url.searchParams.set("token", token);
  return url.toString();
}
