"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Modal, Spinner, TextField } from "@/components/ui";
import { api, errorMessage, setStepUp, setStepUpHandler } from "@/lib/api";

type Settle = { resolve: () => void; reject: (error: Error) => void };

/**
 * Answers `STEP_UP_REQUIRED`: when the API wants a fresh password or emailed code before a sensitive
 * action (bank accounts, changing the email), `api()` calls the handler registered here, which shows
 * the prompt and resolves once the proof is stored. The blocked request then runs again by itself.
 */
export function StepUpProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const settle = useRef<Settle | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);

  useEffect(() => {
    // Parallel blocked requests share one prompt.
    setStepUpHandler(() => {
      inFlight.current ??= new Promise<void>((resolve, reject) => {
        settle.current = { resolve, reject };
        setOpen(true);
      }).finally(() => {
        inFlight.current = null;
        settle.current = null;
      });
      return inFlight.current;
    });
    return () => setStepUpHandler(null);
  }, []);

  const finish = (error?: Error) => {
    setOpen(false);
    if (error) settle.current?.reject(error);
    else settle.current?.resolve();
  };

  return (
    <>
      {children}
      {open && <StepUpPrompt onDone={() => finish()} onCancel={() => finish(new Error("cancelled"))} />}
    </>
  );
}

function StepUpPrompt({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  // null while we ask the API which proof this account can give.
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);
  const [codeSent, setCodeSent] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ hasPassword: boolean }>("/auth/me")
      .then((me) => setHasPassword(me.hasPassword))
      .catch((e) => setError(errorMessage(e)));
  }, []);

  const needsCode = hasPassword === false;
  const showInput = hasPassword === true || (needsCode && codeSent);

  async function sendCode() {
    setBusy(true);
    setError(undefined);
    try {
      await api("/auth/step-up/code", { method: "POST" });
      setCodeSent(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const entered = value.trim();
    if (!entered) {
      setError(needsCode ? "Enter the code we emailed you" : "Enter your password");
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const proof = await api<{ stepUpToken: string; expiresAt: string }>("/auth/step-up", {
        method: "POST",
        body: needsCode ? { code: entered } : { password: value },
      });
      setStepUp(proof);
      onDone();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const footer = (
    <>
      <Button variant="ghost" onClick={onCancel}>
        Cancel
      </Button>
      {showInput ? (
        <Button type="submit" form="step-up-form" loading={busy} disabled={!value.trim()}>
          Confirm
        </Button>
      ) : (
        needsCode && (
          <Button loading={busy} onClick={() => void sendCode()}>
            Email me a code
          </Button>
        )
      )}
    </>
  );

  return (
    <Modal open onClose={onCancel} tone="security" title="Confirm it's you" footer={footer}>
      <form id="step-up-form" noValidate onSubmit={submit} className="space-y-4">
        <p className="text-sm text-muted">
          {hasPassword === null && !error
            ? "One moment…"
            : needsCode
              ? codeSent
                ? "We emailed you a 6-digit code. Enter it to continue."
                : "This action needs a quick check. We'll email you a 6-digit code."
              : "This action needs a quick check. Enter your password to continue."}
        </p>
        {hasPassword === null && !error && <Spinner />}
        {showInput && (
          <TextField
            label={needsCode ? "Emailed code" : "Password"}
            type={needsCode ? "text" : "password"}
            inputMode={needsCode ? "numeric" : undefined}
            autoComplete={needsCode ? "one-time-code" : "current-password"}
            maxLength={needsCode ? 6 : 128}
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            error={error}
          />
        )}
        {!showInput && error && <p className="text-sm text-accent">{error}</p>}
      </form>
    </Modal>
  );
}
