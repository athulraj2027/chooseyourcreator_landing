"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ErrorBox, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { useInvalidate } from "@/lib/query";

type OAuthKind = "digilocker" | { social: string };

/** Landing page for DigiLocker and social-account OAuth redirects. */
export default function OAuthCallbackPage() {
  const router = useRouter();
  const invalidate = useInvalidate();
  const [error, setError] = useState<unknown>(null);
  const [back, setBack] = useState("/settings?tab=social");
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    const saved = sessionStorage.getItem("cyc.oauth");
    sessionStorage.removeItem("cyc.oauth");

    let ctx: { kind: OAuthKind; redirectUri: string; back: string } | null = null;
    try {
      ctx = saved ? JSON.parse(saved) : null;
    } catch {
      ctx = null;
    }
    if (ctx?.back) setBack(ctx.back);
    else if (ctx?.kind === "digilocker") setBack("/settings?tab=digilocker");

    // The provider sent the user back with an error (they pressed Cancel, or the app is not allowed to use their account).
    const refused = params.get("error");
    if (refused) {
      const detail = params.get("error_description");
      return setError(new Error(refused === "access_denied" ? "The connection was cancelled." : `The connection was refused${detail ? `: ${detail}` : "."}`));
    }
    if (!code || !state || !ctx) return setError(new Error("This link has expired. Start the connection again."));

    const run =
      ctx.kind === "digilocker"
        ? api("/digilocker/connect/callback", { method: "POST", body: { code, state, redirectUri: ctx.redirectUri } })
        : api(`/social/connect/${ctx.kind.social}/callback`, { method: "POST", body: { code, state } });
    const target = ctx.back || "/settings";
    run
      .then(() => {
        invalidate("/digilocker", "/social");
        router.replace(target);
      })
      .catch(setError);
  }, [router, invalidate]);

  return error ? (
    <div className="mx-auto max-w-md space-y-4 py-16">
      <ErrorBox error={error} />
      <Link href={back} className="btn-ghost">Back to settings</Link>
    </div>
  ) : (
    <Loading label="Finishing the connection…" />
  );
}
