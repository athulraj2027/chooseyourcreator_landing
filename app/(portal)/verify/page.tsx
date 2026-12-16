"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mail, Smartphone } from "lucide-react";
import { Button, ErrorToast, TextField } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ApiError, api, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { checkOtp, checkPhoneRequired, focusFirstInvalid } from "@/lib/validate";
import { CODES_SENT_KEY, needsVerification, pendingVerification } from "@/lib/verification";

const OTP_CLASS = "[&_input]:text-center [&_input]:text-lg [&_input]:tracking-[0.4em]";

const mask = (v: string | null | undefined) => {
  if (!v) return "";
  const [name = "", domain = ""] = v.split("@");
  return `${name.slice(0, 2)}•••@${domain}`;
};

/** Counts down a resend cooldown in seconds. */
function useCooldown() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return [left, setLeft] as const;
}

/** Reads "wait 42s" out of a cooldown error. */
const secondsIn = (e: unknown) => {
  const m = e instanceof ApiError ? /(\d+)s/.exec(e.message) : null;
  return m ? Number(m[1]) : 60;
};

export default function VerifyPage() {
  const { status, user, logout } = useAuth();
  const router = useRouter();
  const pending = pendingVerification(user);

  // Guards: signed out -> login; nothing left to verify -> dashboard.
  useEffect(() => {
    if (status === "anon") router.replace("/login?next=/verify");
    if (status === "authed" && !needsVerification(user)) router.replace("/dashboard");
  }, [status, user, router]);

  if (status !== "authed" || !needsVerification(user)) {
    return <div className="grid min-h-svh place-items-center text-sm text-muted">Loading…</div>;
  }

  return (
    <div className="relative flex min-h-svh flex-col">
      <div aria-hidden="true" className="dots pointer-events-none absolute inset-0 opacity-70" />
      <header className="relative z-10 flex items-center justify-between px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
          <Image src="/logo.png" alt="" width={38} height={37} priority className="dark:rounded-full dark:bg-white dark:p-1" />
          ChooseYourCreator
        </Link>
        <ThemeToggle className="hover:bg-wash" />
      </header>
      <main className="relative z-10 flex flex-1 items-start justify-center px-4 pb-16 pt-4 sm:items-center sm:pt-0">
        <div className="form-shell w-full max-w-md p-6 sm:p-8">
          {pending.email ? <EmailStep /> : <PhoneStep />}
          <button type="button" onClick={() => void logout().then(() => router.replace("/login"))} className="mt-6 block w-full cursor-pointer text-center text-xs text-muted underline">
            Sign out
          </button>
        </div>
      </main>
    </div>
  );
}

/** Step 1 (email sign-ups only): confirm the code sent to the email address. */
function EmailStep() {
  const { user, reload } = useAuth();
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | undefined>();
  const [serverErr, setServerErr] = useState<string | undefined>();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useCooldown();
  const asked = useRef(false);

  const send = useCallback(async (quiet = false) => {
    setSending(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api<{ email?: { cooldownSeconds?: number } }>("/auth/verification/send", { method: "POST" });
      setCooldown(res.email?.cooldownSeconds ?? 60);
      if (!quiet) setNotice("We sent you a new code.");
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) {
        setCooldown(secondsIn(e));
        setNotice("A code was sent a moment ago. Check your inbox.");
      } else if (!quiet) setError(e);
    } finally {
      setSending(false);
    }
  }, [setCooldown]);

  // Arriving from signup: the code is already on its way. Arriving from login: send one.
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    const sentAt = Number(sessionStorage.getItem(CODES_SENT_KEY) ?? 0);
    if (Date.now() - sentAt < 60_000) setCooldown(Math.max(1, 60 - Math.floor((Date.now() - sentAt) / 1000)));
    else void send(true);
  }, [send, setCooldown]);

  async function submit() {
    const bad = checkOtp("email")(code);
    setErr(bad ?? undefined);
    if (bad) return focusFirstInvalid();
    setBusy(true);
    setError(null);
    setServerErr(undefined);
    try {
      await api("/auth/verification/verify", { method: "POST", body: { emailCode: code.trim() } });
      sessionStorage.removeItem(CODES_SENT_KEY);
      await reload(); // the page then moves on to the phone step by itself
    } catch (e) {
      setServerErr(fieldErrors(e).emailCode);
      setError(e);
      setBusy(false);
    }
  }

  const wrong = error instanceof ApiError && (error.status === 401 || error.status === 429);
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <p className="text-xs font-medium text-muted">Step 1 of 2</p>
      <h1 className="h-display mt-1 text-3xl">Verify your email</h1>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
        <Mail className="size-4 shrink-0" aria-hidden="true" /> We sent a 6-digit code to {mask(user?.email)}
      </p>
      <div className="mt-6 space-y-4">
        <TextField label="Email code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" className={OTP_CLASS} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} check={checkOtp("email")} error={err ?? serverErr} />
        {notice && <p className="text-xs text-muted">{notice}</p>}
        <ErrorToast error={!serverErr ? error : null} message={wrong ? "That code is wrong or has expired. Try again." : undefined} />
        <Button type="submit" loading={busy} className="w-full !py-2.5">
          Verify email
        </Button>
        <ResendLink cooldown={cooldown} sending={sending} onClick={() => void send()} />
      </div>
    </form>
  );
}

/** Step 2 (everyone, Google included): add a phone number, then confirm it with a code. */
function PhoneStep() {
  const { user, reload } = useAuth();
  const stepNo = user?.email && user.emailVerifiedAt ? "Last step" : "Step 2 of 2";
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
      if (e instanceof ApiError && e.status === 429) {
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

  const wrong = error instanceof ApiError && (error.status === 401 || error.status === 429);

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
          <Button type="submit" loading={busy} className="w-full !py-2.5">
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
        <Button type="submit" loading={busy} className="w-full !py-2.5">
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
