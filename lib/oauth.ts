import { api } from "./api";

export type OAuthKind = "digilocker" | { social: string };
export interface OAuthContext {
  kind: OAuthKind;
  redirectUri: string;
  back: string;
}

const KEY = "cyc.oauth";
/** How long a started connection may take to come back (the server's state lives 10 minutes). */
const MAX_AGE_MS = 15 * 60 * 1000;

/**
 * Remembers where the connection started. It goes in both storages: sessionStorage is per tab, and on
 * phones the provider (Instagram) often hands the redirect to another tab or browser app, which would
 * lose it. localStorage is shared by every tab of the same browser, so it survives that hop.
 */
function remember(ctx: OAuthContext) {
  const text = JSON.stringify({ ...ctx, at: Date.now() });
  sessionStorage.setItem(KEY, text);
  localStorage.setItem(KEY, text);
}

/** Reads and clears the saved context from either storage. Null when missing, unreadable or too old. */
export function takeOAuthContext(): OAuthContext | null {
  const saved = sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  localStorage.removeItem(KEY);
  if (!saved) return null;
  try {
    const { at, ...ctx } = JSON.parse(saved) as OAuthContext & { at?: number };
    if (typeof at === "number" && Date.now() - at > MAX_AGE_MS) return null;
    return ctx.kind && ctx.redirectUri ? ctx : null;
  } catch {
    return null;
  }
}

/** Starts an OAuth redirect (DigiLocker or a social platform) and remembers where to resume. */
export async function startOAuth(kind: OAuthKind) {
  const redirectUri = `${window.location.origin}/oauth/callback`;
  const path = kind === "digilocker" ? "/digilocker/connect/authorize" : `/social/connect/${kind.social}/authorize`;
  const { authorizationUrl } = await api<{ authorizationUrl: string }>(path, { method: "POST", body: { redirectUri } });
  remember({ kind, redirectUri, back: window.location.pathname + window.location.search });
  window.location.href = authorizationUrl;
}
