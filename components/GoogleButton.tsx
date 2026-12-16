"use client";

import { useEffect, useRef } from "react";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

type GoogleId = {
  initialize: (config: { client_id: string; callback: (r: { credential: string }) => void; use_fedcm_for_button?: boolean; use_fedcm_for_prompt?: boolean }) => void;
  renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let scriptPromise: Promise<void> | null = null;
function loadScript() {
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Google sign-in could not be loaded"));
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export const googleEnabled = Boolean(CLIENT_ID);

/** Google's own button; hands back the ID token the API verifies. Renders nothing without NEXT_PUBLIC_GOOGLE_CLIENT_ID. */
export function GoogleButton({ onToken, text = "continue_with" }: { onToken: (idToken: string) => void; text?: "signin_with" | "signup_with" | "continue_with" }) {
  const box = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  callback.current = onToken;

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.google) return;
        window.google.accounts.id.initialize({ client_id: CLIENT_ID, callback: (r) => callback.current(r.credential),
          // The classic popup is more forgiving than FedCM while a new origin is still propagating.
          use_fedcm_for_button: false,
          use_fedcm_for_prompt: false,
        });
        window.google.accounts.id.renderButton(box.current, { theme: "outline", size: "large", text, shape: "rectangular", width: Math.min(400, Math.round(box.current.parentElement?.offsetWidth ?? 320)) });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (!CLIENT_ID) return null;
  const label = text === "signup_with" ? "Sign up with Google" : text === "signin_with" ? "Sign in with Google" : "Continue with Google";
  // Same look as the form buttons. Google's own (invisible) button sits on top and receives the click.
  return (
    <div className="group relative w-full">
      <div aria-hidden="true" className="btn btn-ghost pointer-events-none w-full !py-2.5 group-hover:bg-wash">
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
          <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9Z" />
          <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z" />
          <path fill="#FBBC05" d="M5.400 14.400a7.200 7.200 0 0 1 0-4.800V6.500H1.400a12 12 0 0 0 0 11l4-3.100Z" />
          <path fill="#EA4335" d="M12 4.800c1.800 0 3.300.6 4.600 1.800l3.400-3.400A12 12 0 0 0 1.400 6.500l4 3.100C6.300 6.900 8.900 4.800 12 4.800Z" />
        </svg>
        {label}
      </div>
      <div ref={box} className="absolute inset-0 overflow-hidden opacity-[0.01] [&_iframe]:!h-full [&_iframe]:!w-full" />
    </div>
  );
}
