"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Building2, Check, User } from "lucide-react";
import { WheelPicker } from "@/components/WheelPicker";
import { useCooldown } from "@/lib/useCooldown";
import { checkEmail, checkOtp, checkPassword, focusFirstInvalid } from "@/lib/validate";
import { GoogleButton, googleEnabled } from "@/components/GoogleButton";
import { Button, ChipSelect, ErrorToast, FieldError, TextAreaField, TextField } from "@/components/ui";
import { ApiError, api, fieldErrors } from "@/lib/api";
import { useAuth, type PendingSignup } from "@/lib/auth";
import { cn } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { buildProfile, OnboardingProvider, questionsFor, useOnboarding, type Question, type Role } from "@/lib/onboarding";

/** The started email signup survives a reload (the token only; the server holds the rest). */
const PENDING_KEY = "cyc.signup.pending";

const blank = (s: string) => (s.trim() === "" ? undefined : s.trim());

export default function SignupPage() {
  return (
    <OnboardingProvider>
      <Onboarding />
    </OnboardingProvider>
  );
}

function Onboarding() {
  const { signup, verifySignup } = useAuth();
  const router = useRouter();
  const { options } = useMeta();
  const { role, index, answers, setRole, setIndex, set, reset } = useOnboarding();

  const [started, setStarted] = useState(role !== null && index > 0);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const fields = fieldErrors(error);

  // Account details are kept in memory only: never written to storage.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [accountErrors, setAccountErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<PendingSignup | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(PENDING_KEY);
      if (saved) setPending(JSON.parse(saved) as PendingSignup);
    } catch {
      sessionStorage.removeItem(PENDING_KEY);
    }
  }, []);

  function clearPending() {
    sessionStorage.removeItem(PENDING_KEY);
    setPending(null);
  }

  const questions = role ? questionsFor(role) : [];
  const onAccount = started && role !== null && index >= questions.length;
  const total = questions.length + 2; // role + questions + account
  const position = !started || !role ? 0 : onAccount ? questions.length + 1 : index + 1; // filled segments: 0 = role step
  const question = started && role && !onAccount ? questions[index] : undefined;

  async function next(q: Question) {
    const msg = q.check?.(answers) ?? null;
    if (msg) return (setLocalError(msg), focusFirstInvalid());
    // A referral code is checked with the server here, so a wrong one never survives to the last step.
    if (q.key === "referralCode" && answers.referralCode.trim()) {
      setChecking(true);
      try {
        await api("/affiliate/referral-codes/check", { query: { code: answers.referralCode.trim() }, auth: false });
      } catch (e) {
        setChecking(false);
        setLocalError(e instanceof ApiError && e.status === 429 ? "Too many requests. Please wait a moment and try again." : e instanceof ApiError && e.status === 400 ? "That referral code is not valid. Check it, or skip this question." : "We couldn't check the code right now. Try again, or skip this question.");
        return focusFirstInvalid();
      }
      setChecking(false);
    }
    setLocalError(null);
    setError(null);
    setIndex(index + 1);
  }

  function back() {
    setLocalError(null);
    if (onAccount) return setIndex(questions.length - 1);
    if (index === 0) return setStarted(false);
    setIndex(index - 1);
  }

  function validateAccount() {
    const e: Record<string, string> = {};
    if (!googleToken) {
      const m = checkEmail(email);
      if (m) e.email = m;
      const p = checkPassword(password);
      if (p) e.password = p;
    }
    setAccountErrors(e);
    if (Object.keys(e).length) focusFirstInvalid();
    return Object.keys(e).length === 0;
  }

  async function submit(token: string | null = googleToken) {
    if (!role) return;
    if (!token && !validateAccount()) return;
    setBusy(true);
    setError(null);
    const credentials = token
      ? { provider: "GOOGLE", idToken: token, referralSource: answers.referralSource }
      : { provider: "EMAIL", email: email.trim(), password, referralSource: answers.referralSource };
    const body = { ...credentials, role, profile: buildProfile(role, answers), ...(role === "CREATOR" ? { referralCode: blank(answers.referralCode) } : {}) };
    try {
      const outcome = await signup(body);
      if (outcome.status === "verify") {
        // Nothing exists yet: confirm the emailed code to create the account. The answers stay saved in case of a typo.
        sessionStorage.setItem(PENDING_KEY, JSON.stringify(outcome));
        setPending(outcome);
        setBusy(false);
        return;
      }
      reset();
      router.replace("/verify");
    } catch (e) {
      // Send the person to the question the server rejected.
      const keys = Object.keys(fieldErrors(e)).map((k) => k.replace(/^profile\./, ""));
      const at = questions.findIndex((q) => keys.includes(q.key));
      if (at >= 0) setIndex(at);
      setError(e);
      setBusy(false);
    }
  }

  const err = (key: string) => accountErrors[key] ?? fields[key];

  async function confirm(code: string) {
    if (!pending) return;
    await verifySignup(pending.signupToken, code);
    clearPending();
    reset();
    router.replace("/verify");
  }

  return (
    <div className="form-shell w-full max-w-lg p-6 sm:p-8">
      <div className="mb-5 flex gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors", i <= position ? "bg-ink" : "bg-line")} />
        ))}
      </div>

      {!started && (
        <>
          <h1 className="h-display text-3xl">Join ChooseYourCreator</h1>
          <p className="mt-1 text-sm text-muted">How will you use it?</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {(
              [
                { id: "CREATOR", title: "I'm a creator", text: "Find paid campaigns, sign agreements and get paid.", icon: User },
                { id: "BRAND", title: "I'm a brand", text: "Post campaigns and work with creators you can trust.", icon: Building2 },
              ] as const
            ).map(({ id, title, text, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setRole(id as Role)}
                aria-pressed={role === id}
                className={cn("relative cursor-pointer rounded-2xl border p-4 text-left transition-colors", role === id ? "border-ink bg-ink/[0.08]" : "border-ink/10 bg-ink/[0.04] hover:border-ink/40")}
              >
                {role === id && <Check className="absolute right-3 top-3 size-4" />}
                <Icon className="mb-3 size-5 text-pop" />
                <p className="font-medium">{title}</p>
                <p className="mt-1 text-xs text-muted">{text}</p>
              </button>
            ))}
          </div>
          <Button className="mt-6 w-full !py-2.5" disabled={!role} onClick={() => (setStarted(true), setLocalError(null))}>
            Continue
          </Button>
        </>
      )}

      {question && role && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void next(question);
          }}
        >
          <button type="button" onClick={back} className="mb-4 inline-flex cursor-pointer items-center gap-1 text-xs text-muted hover:text-ink">
            <ArrowLeft className="size-3.5" /> Back
          </button>
          <p className="text-xs font-medium text-muted">
            Question {index + 1} of {questions.length}
          </p>
          <h1 className="h-display mt-1 text-3xl">{question.title}</h1>
          {question.hint && <p className="mt-1 text-sm text-muted">{question.hint}</p>}
          <div className="mt-6">
            <QuestionInput q={question} error={localError ?? fields[question.key] ?? fields[`profile.${question.key}`]} options={options} />
          </div>
          <ErrorToast error={error} />
          <div className="mt-6 flex gap-2">
            {!question.required && (
              <Button variant="ghost" className="!py-2.5" onClick={() => {
                  // Skipping a question drops anything half-typed in it (a rejected referral code must not be sent).
                  if (question.type === "text") set(question.field, "" as never);
                  setLocalError(null);
                  setIndex(index + 1);
                }}>
                Skip
              </Button>
            )}
            <Button type="submit" loading={checking} className="flex-1 !py-2.5">
              Continue
            </Button>
          </div>
        </form>
      )}

      {onAccount && pending && (
        <CodeStep
          pending={pending}
          onConfirm={confirm}
          onChangeEmail={clearPending}
          onExpired={clearPending}
        />
      )}

      {onAccount && !pending && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <button type="button" onClick={back} className="mb-4 inline-flex cursor-pointer items-center gap-1 text-xs text-muted hover:text-ink">
            <ArrowLeft className="size-3.5" /> Back
          </button>
          <h1 className="h-display text-3xl">Last step: create your account</h1>
          <p className="mt-1 text-sm text-muted">Your answers are saved. Add your login to finish. We'll ask for your phone number next.</p>
          <div className="mt-6 space-y-4">
            {googleToken ? (
              <p className="rounded-lg bg-wash px-3 py-2 text-sm ring-1 ring-line">
                Using your Google account.{" "}
                <button type="button" className="cursor-pointer underline" onClick={() => setGoogleToken(null)}>
                  Use email instead
                </button>
              </p>
            ) : (
              <>
                <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} check={checkEmail} error={err("email")} />
                <TextField label="Password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} check={checkPassword} error={err("password")} hint="At least 8 characters" />
              </>
            )}
            <ErrorToast error={error} />
            <Button type="submit" loading={busy} className="w-full !py-2.5">
              Create account
            </Button>
            {googleEnabled && !googleToken && (
              <>
                <div className="flex items-center gap-3 text-xs text-muted">
                  <span className="h-px flex-1 bg-line" />
                  or
                  <span className="h-px flex-1 bg-line" />
                </div>
                <GoogleButton
                  text="signup_with"
                  onToken={(token) => {
                    setGoogleToken(token);
                    void submit(token);
                  }}
                />
              </>
            )}
          </div>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-ink underline">
          Sign in
        </Link>
      </p>
    </div>
  );

}

/** One input per question type, all bound to the onboarding context. */
function QuestionInput({ q, error, options }: { q: Question; error: string | undefined; options: (group: string) => { value: string; label: string }[] }) {
  const { answers, set } = useOnboarding();

  switch (q.type) {
    case "text":
      return (
        <TextField
          autoFocus
          type={q.inputType ?? "text"}
          placeholder={q.placeholder}
          value={String(answers[q.field])}
          onChange={(e) => set(q.field, (q.key === "referralCode" ? e.target.value.toUpperCase() : e.target.value) as never)}
          error={error}
        />
      );
    case "textarea":
      return <TextAreaField autoFocus rows={4} maxLength={q.maxLength} value={String(answers[q.field])} onChange={(e) => set(q.field, e.target.value as never)} error={error} />;
    case "choice": {
      const value = String(answers[q.field]);
      const opts = options(q.group);
      return (
        <div>
          <div className="grid gap-2 sm:grid-cols-2">
            {opts.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={value === o.value}
                onClick={() => set(q.field, o.value as never)}
                className={cn("cursor-pointer rounded-xl border px-4 py-3 text-left text-sm transition-colors", value === o.value ? "border-ink bg-ink/[0.08] font-medium" : "border-ink/10 bg-ink/[0.04] hover:border-ink/40")}
              >
                {o.label}
              </button>
            ))}
          </div>
          <div className="mt-2"><FieldError message={error} /></div>
        </div>
      );
    }
    case "multi":
      return <ChipSelect options={options(q.group)} value={answers[q.field]} onChange={(next) => set(q.field, next)} max={q.max} error={error} />;
    case "wheel":
      return <WheelQuestion q={q} error={error} />;
    case "pair":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Country" value={answers.country} onChange={(e) => set("country", e.target.value)} />
          <TextField label="City" value={answers.city} onChange={(e) => set("city", e.target.value)} />
        </div>
      );
  }
}

/** Shows the wheel at its starting value and records that value, so an untouched wheel still counts as an answer. */
function WheelQuestion({ q, error }: { q: Extract<Question, { type: "wheel" }>; error: string | undefined }) {
  const { answers, set } = useOnboarding();
  const current = Number(answers[q.field]);
  useEffect(() => {
    if (!current) set(q.field, String(q.initial) as never);
  }, [current, q, set]);
  return (
    <div>
      <WheelPicker label={q.title} min={q.min} max={q.max} value={current || q.initial} onChange={(v) => set(q.field, String(v) as never)} />
      <div className="mt-2 flex justify-center"><FieldError message={error} /></div>
    </div>
  );
}

/** Last step of an email signup: the account is created only once this code is confirmed. */
function CodeStep({ pending, onConfirm, onChangeEmail, onExpired }: { pending: PendingSignup; onConfirm: (code: string) => Promise<void>; onChangeEmail: () => void; onExpired: () => void }) {
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState<string | undefined>();
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useCooldown();

  useEffect(() => {
    setCooldown(pending.resendAfterSeconds);
  }, [pending, setCooldown]);

  async function submit() {
    const bad = checkOtp("email")(code);
    setCodeErr(bad ?? undefined);
    if (bad) return focusFirstInvalid();
    setBusy(true);
    setError(null);
    try {
      await onConfirm(code.trim());
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) return onExpired(); // the pending signup is gone: start the last step again
      setCodeErr(e instanceof ApiError && e.status === 401 ? "That code is wrong or has expired. Try again." : undefined);
      setError(e);
      setBusy(false);
    }
  }

  async function resend() {
    setSending(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api<{ resendAfterSeconds?: number }>("/onboarding/signup/resend", { method: "POST", body: { signupToken: pending.signupToken }, auth: false });
      setCooldown(res.resendAfterSeconds ?? 60);
      setNotice("We sent you a new code.");
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) return onExpired();
      const m = e instanceof ApiError && e.status === 429 ? /(\d+)s/.exec(e.message) : null;
      if (m) setCooldown(Number(m[1]));
      else setError(e);
    } finally {
      setSending(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <button type="button" onClick={onChangeEmail} className="mb-4 inline-flex cursor-pointer items-center gap-1 text-xs text-muted hover:text-ink">
        <ArrowLeft className="size-3.5" /> Use a different email
      </button>
      <h1 className="h-display text-3xl">Check your email</h1>
      <p className="mt-1 text-sm text-muted">We sent a 6-digit code to {pending.email}. Your account is created once you confirm it.</p>
      <div className="mt-6 space-y-4">
        <TextField label="Email code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" className="[&_input]:text-center [&_input]:text-lg [&_input]:tracking-[0.4em]" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} check={checkOtp("email")} error={codeErr} autoFocus />
        {notice && <p className="text-xs text-muted">{notice}</p>}
        <ErrorToast error={!codeErr ? error : null} />
        <Button type="submit" loading={busy} className="w-full !py-2.5">
          Create account
        </Button>
        <button type="button" disabled={cooldown > 0 || sending} onClick={() => void resend()} className="cursor-pointer text-xs text-muted underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60">
          {cooldown > 0 ? `Resend code in ${cooldown}s` : sending ? "Sending…" : "Resend code"}
        </button>
      </div>
    </form>
  );
}
