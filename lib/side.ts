/** The two kinds of account. Each has its own landing, signup, sign-in and password reset pages. */
export type Side = "CREATOR" | "BRAND";

/** Remembers which side this browser last signed in to, so `/login` can open the right page (read by proxy.ts). Holds no secret. */
export function rememberSide(role: string) {
  if (role !== "CREATOR" && role !== "BRAND") return;
  document.cookie = `cyc_side=${role.toLowerCase()}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

/** Where a signed-in person lands: creators open on their feed, brands on their dashboard. */
export const homePath = (role: string | null | undefined) => (role === "CREATOR" ? "/feed" : "/dashboard");

/** sidePath("/login", "CREATOR") -> "/login/creator" */
export const sidePath = (base: "/login" | "/signup" | "/forgot-password", side: Side) => `${base}/${side.toLowerCase()}`;
