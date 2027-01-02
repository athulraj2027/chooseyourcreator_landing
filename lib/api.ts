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

/** `minFollowers` -> `min followers`, `budgetMaxPerCreator` -> `budget max per creator`. */
const words = (id: string) => id.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();

/**
 * Turns the API's validation wording (schema field names, library phrasing) into plain sentences.
 * `minFollowers cannot exceed maxFollowers` -> `Min followers cannot exceed max followers`.
 */
export function friendlyMessage(raw: string): string {
  let m = raw.trim();
  let hit: RegExpMatchArray | null;
  if ((hit = m.match(/expected string to have >=?\s*(\d+) character/i))) m = `Must be at least ${hit[1]} characters`;
  else if ((hit = m.match(/expected string to have <=?\s*(\d+) character/i))) m = `Must be at most ${hit[1]} characters`;
  else if ((hit = m.match(/expected (?:number|int\w*) to be >=?\s*(-?[\d.]+)/i))) m = `Must be ${hit[1]} or more`;
  else if ((hit = m.match(/expected (?:number|int\w*) to be <=?\s*(-?[\d.]+)/i))) m = `Must be ${hit[1]} or less`;
  else if (/expected (number|int\w*), received (NaN|string|undefined|null)/i.test(m)) m = "Enter a valid number";
  else if (/expected string, received (undefined|null)/i.test(m)) m = "This field is required";
  else if (/^invalid input/i.test(m)) m = "Enter a valid value";
  else if (/invalid (date|datetime)/i.test(m)) m = "Choose a valid date";
  else if (/invalid enum value|invalid option/i.test(m)) m = "Choose one of the options";
  // Any remaining camelCase identifier is a schema field name: spell it out.
  m = m.replace(/\b[a-z]+(?:[A-Z][a-z0-9]*)+\b/g, words);
  return m.charAt(0).toUpperCase() + m.slice(1);
}

/** Server validation errors keyed by field name, e.g. `{ email: "Enter a valid email" }`, in plain words. */
export function fieldErrors(error: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!(error instanceof ApiError) || !Array.isArray(error.details)) return out;
  for (const item of error.details as { path?: unknown; message?: unknown }[]) {
    if (typeof item?.path !== "string" || typeof item.message !== "string") continue;
    // "body.profile.age" -> "profile.age"; keep the full tail so nested forms can look it up.
    const key = item.path.replace(/^(body|query|params)\./, "");
    out[key] ??= friendlyMessage(item.message);
  }
  return out;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 429 && !/before requesting|upload/i.test(error.message)) return "Too many requests. Please wait a moment and try again.";
  if (error instanceof ApiError && error.code === "VALIDATION_ERROR") return "Please check the highlighted fields and try again.";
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
  if (!next) stepUp = null; // a proof belongs to the session that made it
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

// ---- step-up -------------------------------------------------------------------------------

/**
 * Sensitive actions (bank accounts, changing the email) answer `403 STEP_UP_REQUIRED` until the
 * user re-enters their password or an emailed code. The proof lives only in memory (a reload asks
 * again) and rides on `X-Step-Up-Token` until it expires.
 */
let stepUp: { token: string; expiresAt: number } | null = null;
let stepUpHandler: (() => Promise<void>) | null = null;

export function setStepUp(proof: { stepUpToken: string; expiresAt: string } | null) {
  stepUp = proof ? { token: proof.stepUpToken, expiresAt: new Date(proof.expiresAt).getTime() } : null;
}

/** Registered by `StepUpProvider`: shows the prompt, stores the proof with `setStepUp`, rejects if the user backs out. */
export function setStepUpHandler(handler: (() => Promise<void>) | null) {
  stepUpHandler = handler;
}

// ---- refresh -------------------------------------------------------------------------------

let refreshing: Promise<boolean> | null = null;

/** Whose token it is. Only used to tell two accounts apart, never to trust anything. */
function subject(token: string): string | null {
  try {
    return JSON.parse(atob(token.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/"))).sub ?? null;
  } catch {
    return null;
  }
}

/** Tabs share localStorage but each keeps its own copy: pick up a session another tab has renewed. */
function adoptStored(): "adopted" | "other-account" | "unchanged" {
  let stored: Tokens | null = null;
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Tokens | null;
  } catch {
    return "unchanged";
  }
  if (!stored || !tokens || stored.refreshToken === tokens.refreshToken) return "unchanged";
  if (subject(stored.accessToken) !== subject(tokens.accessToken)) {
    // Another account signed in on this browser: start over as that one, sending nothing more as this one.
    window.location.reload();
    return "other-account";
  }
  tokens = stored;
  return "adopted";
}

/** Exchanges the refresh token. Resolves false (and clears the session) when it is no longer valid. */
export function refreshSession(): Promise<boolean> {
  load();
  if (!tokens) return Promise.resolve(false);
  // Sending a refresh token that another tab has already used would end the session.
  const found = refreshing ? "unchanged" : adoptStored();
  if (found !== "unchanged") return Promise.resolve(found === "adopted");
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
      if (res.status === 401 || res.status === 403) {
        const since = adoptStored(); // another tab may have renewed it while we were asking
        if (since !== "unchanged") return since === "adopted";
        setTokens(null);
      }
      return false;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/**
 * For a call that revokes this session and answers with a new one (changing the password). Requests
 * that get a 401 while it runs wait for the new tokens instead of refreshing with the revoked ones.
 */
export async function replaceSession(path: string, body: unknown): Promise<void> {
  await refreshSession(); // a fresh access token, so a 401 from this call is about what was sent
  let done: (ok: boolean) => void = () => {};
  refreshing = new Promise<boolean>((resolve) => (done = resolve));
  try {
    const { tokens: next } = await api<{ tokens: Tokens }>(path, { method: "POST", body, refresh: false });
    setTokens(next);
  } finally {
    refreshing = null;
    done(!!tokens);
  }
}

// ---- requests ------------------------------------------------------------------------------

type QueryValue = string | number | boolean | null | undefined | (string | number)[];

export type ApiOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Send the Authorization header (default true). */
  auth?: boolean;
  /** Refresh and retry on a 401 (default true). */
  refresh?: boolean;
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
  if (stepUp && stepUp.expiresAt - Date.now() > 5_000) headers["X-Step-Up-Token"] = stepUp.token;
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
    if (res.status === 401 && opts.auth !== false && opts.refresh !== false && tokens && (await refreshSession())) {
      res = await send(path, opts);
    }
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new ApiError(0, "NETWORK", "Can't reach the server. Check your connection and try again.");
  }

  let json = await res.json().catch(() => null);
  if (res.status === 403 && json?.error?.code === "STEP_UP_REQUIRED" && stepUpHandler) {
    try {
      await stepUpHandler();
    } catch {
      // Backed out of the prompt: report the original refusal.
      throw new ApiError(403, "STEP_UP_REQUIRED", json.error.message ?? "Please confirm it's you to continue");
    }
    try {
      res = await send(path, opts);
    } catch (error) {
      if ((error as Error)?.name === "AbortError") throw error;
      throw new ApiError(0, "NETWORK", "Can't reach the server. Check your connection and try again.");
    }
    json = await res.json().catch(() => null);
  }
  if (!res.ok || json?.success === false) {
    const err = json?.error;
    throw new ApiError(res.status, err?.code ?? "ERROR", err?.message ?? `Request failed (${res.status})`, err?.details);
  }
  return (json && "data" in json ? json.data : json) as T;
}
