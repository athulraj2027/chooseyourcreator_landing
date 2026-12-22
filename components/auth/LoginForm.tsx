"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { checkEmail, focusFirstInvalid } from "@/lib/validate";
import { GoogleButton, googleEnabled } from "@/components/GoogleButton";
import { BRANDS_PATH, CREATORS_PATH } from "@/components/landing/parts";
import { Button, ErrorToast, TextField } from "@/components/ui";
import { ApiError, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { homePath, sidePath, type Side } from "@/lib/side";

/** Only same-site paths: never bounce someone to an address a link made up. */
function safeNext(role: Side) {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : homePath(role);
}

/** Each role signs in on its own page; an account of the other kind is pointed to the right one. */
export function LoginForm({ role }: { role: Side }) {
  const { login, loginWithGoogle } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [local, setLocal] = useState<{ email?: string | undefined; password?: string | undefined }>({});

  const fields = fieldErrors(error);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      router.replace(safeNext(role));
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  const kind = { CREATOR: "creator", BRAND: "brand" } as const;
  const other = role === "CREATOR" ? "BRAND" : "CREATOR";
  const wrongSide = error instanceof ApiError && error.code === "WRONG_ACCOUNT_TYPE";
  const noAccount = error instanceof ApiError && error.status === 404;

  return (
    <div className="form-shell w-full max-w-md">
      <h1 className="h-display text-3xl">Sign in to your {kind[role]} account</h1>

      {wrongSide && (
        <div role="alert" className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 pt-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div>
            <p>This is a {kind[other]} account, so it can’t sign in here.</p>
            <Link href={other === "CREATOR" ? CREATORS_PATH : BRANDS_PATH} className="inline-flex min-h-11 items-center font-medium underline">Go to the {kind[other]}s page</Link>
          </div>
        </div>
      )}

      <form
        className="mt-6 space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const bad = { email: checkEmail(email), password: password ? null : "Password is required" };
          setLocal({ email: bad.email ?? undefined, password: bad.password ?? undefined });
          if (bad.email || bad.password) return focusFirstInvalid();
          void run(() => login(email.trim(), password, role));
        }}
      >
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} check={checkEmail} error={local.email ?? fields.email} />
        <div>
          <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} check={(v) => (v ? null : "Password is required")} error={local.password ?? fields.password} />
          <div className="text-right">
            <Link href={sidePath("/forgot-password", role)} className="inline-flex min-h-11 items-center text-sm text-muted underline hover:text-ink">
              Forgot password?
            </Link>
          </div>
        </div>
        <ErrorToast error={!wrongSide && !Object.keys(fields).length ? error : null} message={noAccount ? "No account found for that Google login. Create one first." : undefined} />
        <Button type="submit" loading={busy} disabled={!email.trim() || !password} className="w-full min-h-12 !rounded-full !text-base">
          Sign in
        </Button>
      </form>

      {googleEnabled && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>
          <GoogleButton text="signin_with" onToken={(token) => void run(() => loginWithGoogle(token, role))} />
        </>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        New here?{" "}
        <Link href={sidePath("/signup", role)} className="inline-flex min-h-11 items-center font-medium text-ink underline">
          Create a {kind[role]} account
        </Link>
      </p>
    </div>
  );
}
