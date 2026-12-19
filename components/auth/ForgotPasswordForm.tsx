"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, ErrorToast, TextField } from "@/components/ui";
import { checkEmail, focusFirstInvalid } from "@/lib/validate";
import { ApiError, api, fieldErrors } from "@/lib/api";
import { sidePath, type Side } from "@/lib/side";

export function ForgotPasswordForm({ role }: { role: Side }) {
  const loginPath = sidePath("/login", role);
  const [step, setStep] = useState<"email" | "reset" | "done">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [localEmail, setLocalEmail] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const fields = fieldErrors(error);
  // The server says so when no account has this email: show it on the field and as a toast.
  const noAccount = error instanceof ApiError && error.code === "NOT_FOUND";
  const noAccountText = "No account found with this email. Check the address and try again.";

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="form-shell w-full max-w-md">
      {step === "email" && (
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const bad = checkEmail(email);
            setLocalEmail(bad ?? undefined);
            if (bad) return focusFirstInvalid();
            void run(async () => {
              await api("/auth/password/forgot", { method: "POST", body: { email: email.trim() }, auth: false });
              setStep("reset");
            });
          }}
        >
          <div>
            <h1 className="h-display text-3xl">Reset your password</h1>
            <p className="mt-1 text-sm text-muted">We'll email you a code.</p>
          </div>
          <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} check={checkEmail} error={localEmail ?? fields.email ?? (noAccount ? noAccountText : undefined)} />
          <ErrorToast error={!fields.email ? error : null} message={noAccount ? "No account with this email. Check it and try again." : undefined} />
          <Button type="submit" loading={busy} disabled={!email.trim()} className="w-full min-h-12 !rounded-full !text-base">
            Send code
          </Button>
        </form>
      )}

      {step === "reset" && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await api("/auth/password/reset", { method: "POST", body: { email: email.trim(), code: code.trim(), newPassword }, auth: false });
              setStep("done");
            });
          }}
        >
          <div>
            <h1 className="h-display text-3xl">Enter the code</h1>
            <p className="mt-1 text-sm text-muted">We sent a code to {email.trim()}. Enter it below with your new password.</p>
          </div>
          <TextField label="Code" inputMode="numeric" required value={code} onChange={(e) => setCode(e.target.value)} error={fields.code} />
          <TextField label="New password" type="password" autoComplete="new-password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} error={fields.newPassword} hint="At least 8 characters" />
          <ErrorToast error={!fields.code && !fields.newPassword ? error : null} />
          <Button type="submit" loading={busy} disabled={!code.trim() || !newPassword} className="w-full min-h-12 !rounded-full !text-base">
            Set new password
          </Button>
        </form>
      )}

      {step === "done" && (
        <div className="text-center">
          <h1 className="h-display text-3xl">Password updated</h1>
          <p className="mt-1 text-sm text-muted">Sign in with your new password.</p>
          <Link href={loginPath} className="btn-primary mt-6 w-full min-h-12 !rounded-full !text-base">
            Go to sign in
          </Link>
        </div>
      )}

      {step !== "done" && (
        <p className="mt-6 text-center text-sm text-muted">
          <Link href={loginPath} className="inline-flex min-h-11 items-center underline">
            Back to sign in
          </Link>
        </p>
      )}
    </div>
  );
}
