import { api } from "./api";

/** Starts an OAuth redirect (DigiLocker or a social platform) and remembers where to resume. */
export async function startOAuth(kind: "digilocker" | { social: string }) {
  const redirectUri = `${window.location.origin}/oauth/callback`;
  const path = kind === "digilocker" ? "/digilocker/connect/authorize" : `/social/connect/${kind.social}/authorize`;
  const { authorizationUrl } = await api<{ authorizationUrl: string }>(path, { method: "POST", body: { redirectUri } });
  sessionStorage.setItem("cyc.oauth", JSON.stringify({ kind, redirectUri, back: window.location.pathname + window.location.search }));
  window.location.href = authorizationUrl;
}
