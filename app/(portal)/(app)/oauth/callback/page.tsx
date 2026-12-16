"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ErrorBox, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { useInvalidate } from "@/lib/query";

/** Landing page for DigiLocker and social-account OAuth redirects. */
export default function OAuthCallbackPage() {
  const router = useRouter();
  const invalidate = useInvalidate();
  const [error, setError] = useState<unknown>(null);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    const saved = sessionStorage.getItem("cyc.oauth");
    sessionStorage.removeItem("cyc.oauth");
    if (params.get("error")) return setError(new Error("The connection was cancelled or refused."));
    if (!code || !state || !saved) return setError(new Error("This link has expired. Start the connection again."));

    const ctx = JSON.parse(saved) as { kind: "digilocker" | { social: string }; redirectUri: string; back: string };
    const run =
      ctx.kind === "digilocker"
        ? api("/digilocker/connect/callback", { method: "POST", body: { code, state, redirectUri: ctx.redirectUri } })
        : api(`/social/connect/${ctx.kind.social}/callback`, { method: "POST", body: { code, state } });
    run
      .then(() => {
        invalidate("/digilocker", "/social");
        router.replace(ctx.back || "/settings");
      })
      .catch(setError);
  }, [router, invalidate]);

  return error ? (
    <div className="mx-auto max-w-md space-y-4 py-16">
      <ErrorBox error={error} />
      <Link href="/settings" className="btn-ghost">Back to settings</Link>
    </div>
  ) : (
    <Loading label="Finishing the connection…" />
  );
}
