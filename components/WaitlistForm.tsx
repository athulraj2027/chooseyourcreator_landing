"use client";

import { useState } from "react";

type State = { kind: "idle" | "sending" | "done" } | { kind: "error"; message: string };

const ROLES = [
  { value: "creator", label: "I'm a creator" },
  { value: "brand", label: "I'm a brand" },
] as const;

export function WaitlistForm({ id }: { id: string }) {
  const [role, setRole] = useState<"creator" | "brand">("creator");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    // Our own message instead of the browser's validation bubble.
    const email = String(form.get("email") ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setState({ kind: "error", message: email ? "Enter a valid email address." : "Enter your email address." });
      event.currentTarget.querySelector<HTMLInputElement>("[name=email]")?.focus();
      return;
    }
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          company: form.get("company"),
          role,
          source: new URLSearchParams(window.location.search).get("utm_source") ?? id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
      setState({ kind: "done" });
    } catch (error) {
      setState({ kind: "error", message: error instanceof Error ? error.message : "Something went wrong." });
    }
  }

  if (state.kind === "done") {
    return (
      <p role="status" className="pop card mx-auto max-w-md px-5 py-4 text-sm">
        <strong className="font-semibold">You&apos;re on the list.</strong> We&apos;ll email you when early access opens.
      </p>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="mx-auto w-full max-w-md">
      <fieldset className="relative mb-3 inline-grid grid-cols-2 rounded-lg border border-line bg-surface p-1 text-sm">
        <legend className="sr-only">I am joining as</legend>
        <span
          aria-hidden="true"
          className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-md bg-brand-soft transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
            role === "brand" ? "translate-x-full" : ""
          }`}
        />
        {ROLES.map((option) => (
          <label
            key={option.value}
            data-press
            className={`relative cursor-pointer overflow-hidden rounded-md px-3 py-1.5 font-medium transition-colors duration-300 has-focus-visible:outline-2 has-focus-visible:outline-brand ${
              role === option.value ? "text-brand" : "text-muted hover:text-ink"
            }`}
          >
            <input
              type="radio"
              name="role"
              value={option.value}
              checked={role === option.value}
              onChange={() => setRole(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-1.5 shadow-md sm:flex-row">
        <label htmlFor={`${id}-email`} className="sr-only">Email address</label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          aria-required="true"
          aria-invalid={state.kind === "error"}
          aria-describedby={`${id}-error`}
          onChange={() => state.kind === "error" && setState({ kind: "idle" })}
          autoComplete="email"
          placeholder={role === "brand" ? "you@yourbrand.com" : "you@email.com"}
          className="min-w-0 flex-1 rounded-lg bg-transparent px-3 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-brand"
        />
        {/* Honeypot for bots */}
        <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px]" />
        <button type="submit" disabled={state.kind === "sending"} className="btn-primary px-5 py-2.5 disabled:opacity-60">
          {state.kind === "sending" ? "Joining…" : "Join the waitlist"}
        </button>
      </div>
      <p id={`${id}-error`} role="alert" className="mt-2 min-h-5 text-sm text-accent">
        {state.kind === "error" ? state.message : ""}
      </p>
      <p className="text-xs text-ink/70">Free to join. We only email you about the launch.</p>
    </form>
  );
}
