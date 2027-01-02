"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button, ErrorBox, LinkButton, Loading } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { humanize } from "@/lib/format";
import { takeOAuthContext } from "@/lib/oauth";
import { useInvalidate } from "@/lib/query";

/**
 * Landing page for DigiLocker and social-account OAuth redirects.
 *
 * It is deliberately outside the signed-in shell: on phones the Instagram app often hands the redirect to
 * another browser (or tab) than the one that started it, where this person is not signed in. A social
 * connection is finished from the single-use `state` alone (the server knows the creator and the platform),
 * so it works there too. DigiLocker still needs the signed-in session and the saved context.
 */
export default function OAuthCallbackPage() {
  const router = useRouter();
  const invalidate = useInvalidate();
  const [error, setError] = useState<unknown>(null);
  const [back, setBack] = useState("/social");
  const [done, setDone] = useState<string | null>(null);
  const ran = useRef(false);
  // Set when this browser is not signed in as the person who started the connection.
  const [ask, setAsk] = useState<{ platform: string; account: string; go: () => void } | null>(null);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    // Phones often return in a new tab (Instagram app hand-off), so this also reads localStorage.
    const ctx = takeOAuthContext();

    if (ctx?.back) setBack(ctx.back);
    else if (ctx?.kind === "digilocker") setBack("/settings?tab=digilocker");

    // The provider sent the user back with an error (they pressed Cancel, or the app is not allowed to use their account).
    const refused = params.get("error");
    if (refused) {
      const detail = params.get("error_description");
      return setError(new Error(refused === "access_denied" ? "The connection was cancelled." : `The connection was refused${detail ? `: ${detail}` : "."}`));
    }
    if (!code || !state) return setError(new Error("This link has expired. Start the connection again."));

    if (ctx?.kind === "digilocker") {
      api("/digilocker/connect/callback", { method: "POST", body: { code, state, redirectUri: ctx.redirectUri } })
        .then(() => {
          invalidate("/digilocker", "/social");
          router.replace(ctx.back || "/settings");
        })
        .catch(setError);
      return;
    }

    const send = (confirm: boolean | undefined, auth: boolean) =>
      api<{ platform: string; handle: string | null; confirmationRequired?: boolean; account?: string }>("/social/connect/callback", {
        method: "POST",
        body: { code, state, confirm },
        auth,
      });
    const finish = (confirm?: boolean) =>
      send(confirm, true)
        // A dead sign-in in this browser must not block the connection: finish signed out.
        .catch((e) => (e instanceof ApiError && e.status === 401 ? send(confirm, false) : Promise.reject(e)))
        .then((result) => {
          if (result.confirmationRequired) {
            return setAsk({ platform: humanize(result.platform), account: result.account ?? "", go: () => (setAsk(null), void finish(true)) });
          }
          invalidate("/social");
          // Same browser as the one that started it: carry on where the creator was.
          if (ctx?.back) router.replace(ctx.back);
          else setDone(`${humanize(result.platform)}${result.handle ? ` · @${result.handle}` : ""}`);
        })
        .catch(setError);
    void finish();
  }, [router, invalidate]);

  if (error) {
    return (
      <div className="mx-auto max-w-md space-y-4 px-4 py-16">
        <ErrorBox error={error} />
        <Link href={back} className="btn-ghost">Back to the app</Link>
      </div>
    );
  }
  if (ask) {
    return (
      <div className="mx-auto max-w-md space-y-4 px-4 py-16 text-center">
        <h1 className="h-display text-xl">Connect your {ask.platform}?</h1>
        <p className="text-sm text-muted">It will be linked to the ChooseYourCreator account <strong className="text-ink">{ask.account}</strong>. Continue only if that account is yours.</p>
        <Button className="w-full" onClick={ask.go}>Connect</Button>
        <Link href={back} className="btn-ghost w-full">Cancel</Link>
      </div>
    );
  }
  if (done) {
    return (
      <div className="mx-auto max-w-md space-y-4 px-4 py-16 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-lg bg-pop-soft text-pop-dark"><CheckCircle2 className="size-6" /></span>
        <h1 className="h-display text-xl">Connected</h1>
        <p className="text-sm text-muted">{done} is now linked to your account. You can close this tab and go back to the app, or open it here (you may need to sign in).</p>
        <LinkButton href="/social" variant="primary" className="w-full">Open social accounts</LinkButton>
      </div>
    );
  }
  return <Loading label="Finishing the connection…" />;
}
