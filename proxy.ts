import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Route guard that runs on the server before a page renders, so nobody sees a page flash and then get redirected.
 *
 * The session itself lives in localStorage, which the server cannot read. The browser also keeps a plain
 * `cyc_auth` cookie (set and cleared together with the tokens, see lib/api.ts). It is only a hint for routing:
 * it carries no secret, the API still checks every token, and the client clears it as soon as it finds the
 * session is no longer valid, which is what stops a stale cookie from causing a redirect loop.
 */
const AUTH_COOKIE = "cyc_auth";

/** Pages for visitors only: a signed-in user is sent to the dashboard instead. */
const GUEST_ONLY = ["/", "/login", "/signup", "/forgot-password"];

/** Pages that need a signed-in user: everyone else is sent to the login page. */
const PRIVATE_PREFIXES = [
  "/dashboard",
  "/campaigns",
  "/creators",
  "/brands",
  "/applications",
  "/agreements",
  "/messages",
  "/notifications",
  "/earnings",
  "/billing",
  "/reviews",
  "/analytics",
  "/support",
  "/following",
  "/followers",
  "/referrals",
  "/settings",
  "/social",
  "/oauth",
  "/verify",
];

const isPrivate = (path: string) => PRIVATE_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = request.cookies.get(AUTH_COOKIE)?.value === "1";

  if (signedIn && GUEST_ONLY.includes(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!signedIn && isPrivate(pathname)) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Pages only: skip the API routes, Next internals and files in /public.
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
