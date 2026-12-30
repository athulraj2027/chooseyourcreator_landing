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

/** The side this browser last signed in to, "creator" or "brand" (set by lib/side.ts). */
const SIDE_COOKIE = "cyc_side";

/** Pages for visitors only: a signed-in user is sent to the dashboard instead. */
const GUEST_ONLY = ["/", "/for-creators"];
const GUEST_PREFIXES = ["/login", "/signup", "/forgot-password"];

/** Pages that need a signed-in user: everyone else is sent to sign in. */
const PRIVATE_PREFIXES = [
  "/dashboard",
  "/campaigns",
  "/creators",
  "/brands",
  "/applications",
  "/my-work",
  "/works",
  "/agreements",
  "/messages",
  "/notifications",
  "/earnings",
  "/billing",
  "/invoices",
  "/payments",
  "/reviews",
  "/analytics",
  "/support",
  "/feed",
  "/followers",
  "/not-interested",
  "/referrals",
  "/settings",
  "/social",
  "/verify",
];

const under = (path: string, prefixes: string[]) => prefixes.some((p) => path === p || path.startsWith(`${p}/`));
const isPrivate = (path: string) => under(path, PRIVATE_PREFIXES);
const isGuestOnly = (path: string) => GUEST_ONLY.includes(path) || under(path, GUEST_PREFIXES);

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = request.cookies.get(AUTH_COOKIE)?.value === "1";
  const saved = request.cookies.get(SIDE_COOKIE)?.value;
  const side = saved === "creator" || saved === "brand" ? saved : null;

  if (signedIn && isGuestOnly(pathname)) {
    return NextResponse.redirect(new URL(side === "creator" ? "/feed" : "/dashboard", request.url));
  }

  // Creators and brands sign up and sign in on separate pages, reached from their own landing page. There is no page
  // that asks for a role: a returning visitor goes to their side's page, anyone else to the landing page.
  if (!signedIn && isPrivate(pathname)) {
    if (!side) return NextResponse.redirect(new URL("/", request.url));
    const url = new URL(`/login/${side}`, request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (GUEST_PREFIXES.includes(pathname)) {
    return NextResponse.redirect(new URL(side ? `${pathname}/${side}${search}` : "/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Pages only: skip the API routes, Next internals and files in /public.
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
