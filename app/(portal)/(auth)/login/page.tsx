"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { checkEmail, focusFirstInvalid } from "@/lib/validate";
import { GoogleButton, googleEnabled } from "@/components/GoogleButton";
import { Button, ErrorToast, TextField } from "@/components/ui";
import { ApiError, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";

/** Only same-site paths: never bounce someone to an address a link made up. */
function safeNext() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export default function LoginPage() {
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
      router.replace(safeNext());
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  const noAccount = error instanceof ApiError && error.status === 404;

  return (
    <div className="form-shell w-full max-w-md p-6 sm:p-8">
      <h1 className="h-display text-3xl">Welcome back</h1>
      <p className="mt-1 text-sm text-muted">Sign in to your ChooseYourCreator account.</p>

      <form
        className="mt-6 space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const bad = { email: checkEmail(email), password: password ? null : "Password is required" };
          setLocal({ email: bad.email ?? undefined, password: bad.password ?? undefined });
          if (bad.email || bad.password) return focusFirstInvalid();
          void run(() => login(email.trim(), password));
        }}
      >
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} check={checkEmail} error={local.email ?? fields.email} />
        <div>
          <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} check={(v) => (v ? null : "Password is required")} error={local.password ?? fields.password} />
          <div className="mt-1.5 text-right">
            <Link href="/forgot-password" className="text-xs text-muted underline hover:text-ink">
              Forgot password?
            </Link>
          </div>
        </div>
        <ErrorToast error={!Object.keys(fields).length ? error : null} message={noAccount ? "No account found for that Google login. Create one first." : undefined} />
        <Button type="submit" loading={busy} className="w-full !py-2.5">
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
          <GoogleButton text="signin_with" onToken={(token) => void run(() => loginWithGoogle(token))} />
        </>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        New here?{" "}
        <Link href="/signup" className="font-medium text-ink underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
