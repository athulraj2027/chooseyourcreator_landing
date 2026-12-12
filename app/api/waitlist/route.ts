import { NextResponse } from "next/server";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 5;
// Per-instance only. Use a shared store if you need a hard limit across servers.
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  if (hits.size > 10_000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(ip)) return fail("Too many tries. Wait a minute and try again.", 429);

  const body = await request.json().catch(() => null);
  // Honeypot: real visitors never see or fill this field.
  if (body?.company) return NextResponse.json({ ok: true });

  const email = String(body?.email ?? "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return fail("Enter a valid email address.", 400);
  const role = body?.role === "brand" ? "brand" : "creator";
  const source = String(body?.source ?? "").slice(0, 60);

  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  const secret = process.env.GOOGLE_SHEET_SECRET;
  if (!url || !secret) {
    console.error("Waitlist is not configured: set GOOGLE_SHEET_WEBHOOK_URL and GOOGLE_SHEET_SECRET.");
    return fail("The waitlist isn't open yet. Please try again soon.", 503);
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, email, role, source }),
      signal: AbortSignal.timeout(10_000),
    });
    const result = await res.json();
    if (!result.ok) throw new Error(result.error ?? "Sheet rejected the row");
    return NextResponse.json({ ok: true, duplicate: Boolean(result.duplicate) });
  } catch (error) {
    console.error("Waitlist write failed:", error);
    return fail("We couldn't save your email. Please try again.", 502);
  }
}
