"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { Button, ConfirmModal, ErrorToast, TextField } from "@/components/ui";
import { AuthShell } from "@/components/auth/AuthShell";
import { ApiError, api, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { checkOtp, checkPhoneRequired, focusFirstInvalid } from "@/lib/validate";
import { useCooldown } from "@/lib/useCooldown";
import { homePath } from "@/lib/side";
import { needsVerification } from "@/lib/verification";

const OTP_CLASS = "[&_input]:text-center [&_input]:text-lg [&_input]:tracking-[0.4em]";

/** Reads "wait 42s" out of a cooldown error. */
/** The resend cooldown ("Please wait 42s before requesting…"), as opposed to the general rate limit. */
const isCooldown = (e: unknown) => e instanceof ApiError && e.status === 429 && /before requesting/i.test(e.message);

const secondsIn = (e: unknown) => {
  const m = e instanceof ApiError ? /(\d+)s/.exec(e.message) : null;
  return m ? Number(m[1]) : 60;
};

export default function VerifyPage() {
  const { status, user, role, logout } = useAuth();
  const router = useRouter();
  const [confirmOut, setConfirmOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Guards: signed out -> login; nothing left to verify -> home.
  useEffect(() => {
    if (status === "anon") router.replace("/login?next=/verify");
    if (status === "authed" && !needsVerification(user)) router.replace(homePath(role));
  }, [status, user, role, router]);

  if (status !== "authed" || !needsVerification(user)) {
    return <div className="grid min-h-svh place-items-center text-sm text-muted">Loading…</div>;
  }

  return (
    <AuthShell side={role === "BRAND" ? "BRAND" : "CREATOR"} headline="One last step." text="Confirm your phone number to finish.">
      <div className="form-shell w-full max-w-md">
          <PhoneStep />
          <button type="button" onClick={() => setConfirmOut(true)} className="mt-6 block w-full cursor-pointer text-center text-xs text-muted underline">
            Sign out
          </button>
      </div>
      <ConfirmModal
        open={confirmOut}
        onClose={() => setConfirmOut(false)}
        title="Sign out?"
        text="Your phone number isn't verified yet. You can sign in again later to finish."
        confirmLabel="Sign out"
        loading={signingOut}
        onConfirm={() => {
          setSigningOut(true);
          void logout().then(() => router.replace("/login"));
        }}
      />
    </AuthShell>
  );
}

/** The only step left: add a phone number, then confirm it with a code (the email is verified before signup completes). */
function PhoneStep() {
  const { user, reload } = useAuth();
  const stepNo = "Last step";
  const [phase, setPhase] = useState<"number" | "code">("number");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [code, setCode] = useState("");
  const [phoneErr, setPhoneErr] = useState<string | undefined>();
  const [codeErr, setCodeErr] = useState<string | undefined>();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useCooldown();
  const target = phone.trim();

  async function sendCode(resend = false) {
    const bad = checkPhoneRequired(phone);
    setPhoneErr(bad ?? undefined);
    if (bad) return focusFirstInvalid();
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ cooldownSeconds?: number }>("/auth/otp/send", { method: "POST", body: { channel: "PHONE", target } });
      setCooldown(res.cooldownSeconds ?? 60);
      setCode("");
      setPhase("code");
    } catch (e) {
      if (isCooldown(e)) {
        // A code for this number was just sent: carry on to entering it.
        setCooldown(secondsIn(e));
        if (!resend) setPhase("code");
      } else {
        setPhoneErr(fieldErrors(e).target ?? fieldErrors(e).phone);
        setError(e);
      }
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    const bad = checkOtp("phone")(code);
    setCodeErr(bad ?? undefined);
    if (bad) return focusFirstInvalid();
    setBusy(true);
    setError(null);
    try {
      await api("/auth/otp/verify", { method: "POST", body: { channel: "PHONE", target, code: code.trim() } });
      await reload(); // nothing left to verify: the page sends you to the dashboard
    } catch (e) {
      setCodeErr(fieldErrors(e).code);
      setError(e);
      setBusy(false);
    }
  }

  const wrong = error instanceof ApiError && error.status === 401;

  if (phase === "number") {
    return (
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void sendCode();
        }}
      >
        <p className="text-xs font-medium text-muted">{stepNo}</p>
        <h1 className="h-display mt-1 text-3xl">What's your phone number?</h1>
        <p className="mt-1 text-sm text-muted">We'll text you a code to confirm it.</p>
        <div className="mt-6 space-y-4">
          <TextField label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="+919876543210" hint="International format, starting with +" value={phone} onChange={(e) => setPhone(e.target.value)} check={checkPhoneRequired} error={phoneErr} />
          <ErrorToast error={!phoneErr ? error : null} />
          <Button type="submit" loading={busy} disabled={!phone.trim()} className="w-full !py-2.5">
            Send code
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void verify();
      }}
    >
      <p className="text-xs font-medium text-muted">{stepNo}</p>
      <h1 className="h-display mt-1 text-3xl">Verify your phone</h1>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
        <Smartphone className="size-4 shrink-0" aria-hidden="true" /> We texted a 6-digit code to {target}
      </p>
      <div className="mt-6 space-y-4">
        <TextField label="Phone code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" className={OTP_CLASS} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} check={checkOtp("phone")} error={codeErr} />
        <ErrorToast error={!codeErr ? error : null} message={wrong ? "That code is wrong or has expired. Try again." : undefined} />
        <Button type="submit" loading={busy} disabled={code.trim().length < 6} className="w-full !py-2.5">
          Verify and continue
        </Button>
        <div className="flex items-center justify-between">
          <ResendLink cooldown={cooldown} sending={busy} onClick={() => void sendCode(true)} />
          <button type="button" onClick={() => (setPhase("number"), setError(null))} className="cursor-pointer text-xs text-muted underline">
            Change number
          </button>
        </div>
      </div>
    </form>
  );
}

function ResendLink({ cooldown, sending, onClick }: { cooldown: number; sending: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={cooldown > 0 || sending} onClick={onClick} className="cursor-pointer text-xs text-muted underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60">
      {cooldown > 0 ? `Resend code in ${cooldown}s` : sending ? "Sending…" : "Resend code"}
    </button>
  );
}
