/**
 * Thin client for the ChooseYourCreator API.
 *
 * - Every response is an envelope; `api()` unwraps `data` and throws `ApiError` otherwise.
 * - The access token rides on `Authorization`; on a 401 the refresh token is exchanged once
 *   (single-flight, so parallel requests share one refresh) and the request is retried.
 * - Tokens live in localStorage because the API is on another origin and uses bearer tokens.
 */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");
const STORAGE_KEY = "cyc.session";

export type Tokens = { accessToken: string; refreshToken: string; refreshTokenExpiresAt: string };

export class ApiError extends Error {
  status: number;
  code: string;
  details: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Server validation errors keyed by field name, e.g. `{ email: "Invalid email" }`. */
export function fieldErrors(error: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!(error instanceof ApiError) || !Array.isArray(error.details)) return out;
  for (const item of error.details as { path?: unknown; message?: unknown }[]) {
    if (typeof item?.path !== "string" || typeof item.message !== "string") continue;
    // "body.profile.age" -> "profile.age"; keep the full tail so nested forms can look it up.
    const key = item.path.replace(/^(body|query|params)\./, "");
    out[key] ??= item.message;
  }
  return out;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 429 && !/before requesting/i.test(error.message)) return "Too many requests. Please wait a moment and try again.";
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong";
}

// ---- token store ---------------------------------------------------------------------------

let tokens: Tokens | null = null;
let loaded = false;
const listeners = new Set<() => void>();

/** Routing hint for proxy.ts: present while a session is stored. Holds no secret. */
export const AUTH_COOKIE = "cyc_auth";

function syncAuthCookie(session: Tokens | null) {
  if (typeof document === "undefined") return;
  if (!session) {
    document.cookie = `${AUTH_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
    return;
  }
  const seconds = Math.max(60, Math.floor((new Date(session.refreshTokenExpiresAt).getTime() - Date.now()) / 1000) || 0);
  document.cookie = `${AUTH_COOKIE}=1; Path=/; Max-Age=${seconds}; SameSite=Lax`;
}

/** The session is gone or was never valid: drop the routing hint too, so the guard stops sending the user to the dashboard. */
export function clearAuthCookie() {
  syncAuthCookie(null);
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    tokens = raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    tokens = null;
  }
  syncAuthCookie(tokens); // keeps sessions from before the cookie existed working
}

export function getTokens(): Tokens | null {
  load();
  return tokens;
}

export function setTokens(next: Tokens | null) {
  load();
  tokens = next;
  try {
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private mode: the session lasts until the tab closes.
  }
  syncAuthCookie(next);
  listeners.forEach((fn) => fn());
}

export function onSessionChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

// ---- refresh -------------------------------------------------------------------------------

let refreshing: Promise<boolean> | null = null;

/** Exchanges the refresh token. Resolves false (and clears the session) when it is no longer valid. */
export function refreshSession(): Promise<boolean> {
  load();
  if (!tokens) return Promise.resolve(false);
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${API_URL}/api/v1/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: tokens!.refreshToken }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data?.tokens) {
        setTokens(json.data.tokens as Tokens);
        return true;
      }
      // Only a definite rejection ends the session; a flaky network should not log people out.
      if (res.status === 401 || res.status === 403) setTokens(null);
      return false;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

// ---- requests ------------------------------------------------------------------------------

type QueryValue = string | number | boolean | null | undefined | (string | number)[];

export type ApiOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Send the Authorization header (default true). */
  auth?: boolean;
  /** Makes retries of create/checkout calls safe. */
  idempotencyKey?: string;
  signal?: AbortSignal;
};

function buildUrl(path: string, query?: ApiOptions["query"]) {
  const url = new URL(`${API_URL}/api/v1${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      if (value.length) url.searchParams.set(key, value.join(","));
    } else url.searchParams.set(key, String(value));
  }
  return url.toString();
}

export function newIdempotencyKey() {
  return `web-${crypto.randomUUID()}`;
}

async function send(path: string, opts: ApiOptions) {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;
  if (opts.auth !== false && tokens) headers.Authorization = `Bearer ${tokens.accessToken}`;
  return fetch(buildUrl(path, opts.query), {
    method: opts.method ?? "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal ?? null,
  });
}

export async function api<T = unknown>(path: string, opts: ApiOptions = {}): Promise<T> {
  load();
  let res: Response;
  try {
    res = await send(path, opts);
    if (res.status === 401 && opts.auth !== false && tokens && (await refreshSession())) {
      res = await send(path, opts);
    }
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new ApiError(0, "NETWORK", "Can't reach the server. Check your connection and try again.");
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    const err = json?.error;
    throw new ApiError(res.status, err?.code ?? "ERROR", err?.message ?? `Request failed (${res.status})`, err?.details);
  }
  return (json && "data" in json ? json.data : json) as T;
}
