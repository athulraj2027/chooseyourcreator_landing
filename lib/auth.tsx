"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, ApiError, getTokens, onSessionChange, setTokens, type Tokens } from "./api";
import type { BrandProfile, CreatorProfile, Role, User } from "./types";

export type PendingSignup = { signupToken: string; email: string; expiresInSeconds: number; resendAfterSeconds: number };
export type SignupOutcome = { status: "created" } | ({ status: "verify" } & PendingSignup);

type Status = "loading" | "authed" | "anon" | "error";

type AuthContext = {
  status: Status;
  user: User | null;
  role: Role | null;
  creator: CreatorProfile | null;
  brand: BrandProfile | null;
  /** The signed-in person's display name, whichever profile they have. */
  name: string;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  /** Google signups create the account at once; an email signup only starts: confirm the emailed code with `verifySignup`. */
  signup: (body: unknown) => Promise<SignupOutcome>;
  verifySignup: (signupToken: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Re-reads the user and profile (after editing the profile, verifying a phone, ...). */
  reload: () => Promise<void>;
  retry: () => void;
};

const Ctx = createContext<AuthContext | null>(null);

type Session = { user: User; creator: CreatorProfile | null; brand: BrandProfile | null };

async function fetchSession(): Promise<Session> {
  const { user } = await api<{ user: User }>("/auth/me");
  if (user.role === "CREATOR") {
    const { profile } = await api<{ profile: CreatorProfile }>("/creators/me");
    return { user, creator: profile, brand: null };
  }
  if (user.role === "BRAND") {
    const { profile } = await api<{ profile: BrandProfile }>("/brands/me");
    return { user, creator: null, brand: profile };
  }
  return { user, creator: null, brand: null };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [attempt, setAttempt] = useState(0);

  const adopt = useCallback((next: Session) => {
    // Admin accounts have their own panel; the creator/brand web app has nothing for them.
    if (next.user.role === "ADMIN") {
      setTokens(null);
      setSession(null);
      setStatus("anon");
      throw new ApiError(403, "FORBIDDEN", "Admin accounts sign in to the admin panel, not here.");
    }
    setSession(next);
    setStatus("authed");
  }, []);

  // Restore the session on first load.
  useEffect(() => {
    if (!getTokens()) {
      setStatus("anon");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    fetchSession()
      .then((s) => !cancelled && adopt(s))
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 0) setStatus("error");
        else {
          setTokens(null);
          setStatus("anon");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [adopt, attempt]);

  // Another tab signed out, or the refresh token expired.
  useEffect(
    () =>
      onSessionChange(() => {
        if (!getTokens()) {
          setSession(null);
          setStatus("anon");
          queryClient.clear();
        }
      }),
    [queryClient],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api<{ user: User; tokens: Tokens }>("/auth/login", { method: "POST", body: { email, password }, auth: false });
      setTokens(data.tokens);
      try {
        adopt(await fetchSession());
      } catch (error) {
        setTokens(null);
        throw error;
      }
    },
    [adopt],
  );

  const loginWithGoogle = useCallback(
    async (idToken: string) => {
      const data = await api<{ user: User; tokens: Tokens }>("/auth/google/signin", { method: "POST", body: { idToken }, auth: false });
      setTokens(data.tokens);
      try {
        adopt(await fetchSession());
      } catch (error) {
        setTokens(null);
        throw error;
      }
    },
    [adopt],
  );

  const signup = useCallback(
    async (body: unknown): Promise<SignupOutcome> => {
      const data = await api<Partial<PendingSignup> & { verificationRequired?: boolean; tokens?: Tokens }>("/onboarding/signup", { method: "POST", body, auth: false });
      if (data.verificationRequired) {
        // Email signup: nothing exists yet, so there is no session until the code is confirmed.
        return { status: "verify", signupToken: data.signupToken!, email: data.email!, expiresInSeconds: data.expiresInSeconds ?? 1800, resendAfterSeconds: data.resendAfterSeconds ?? 60 };
      }
      setTokens(data.tokens!);
      adopt(await fetchSession());
      return { status: "created" };
    },
    [adopt],
  );

  const verifySignup = useCallback(
    async (signupToken: string, code: string) => {
      const data = await api<{ tokens: Tokens }>("/onboarding/signup/verify", { method: "POST", body: { signupToken, code }, auth: false });
      setTokens(data.tokens);
      adopt(await fetchSession());
    },
    [adopt],
  );

  const logout = useCallback(async () => {
    const tokens = getTokens();
    if (tokens) {
      // Best effort: the local session ends either way.
      await api("/auth/logout", { method: "POST", body: { refreshToken: tokens.refreshToken } }).catch(() => undefined);
    }
    setTokens(null);
    queryClient.clear();
    setSession(null);
    setStatus("anon");
  }, [queryClient]);

  const reload = useCallback(async () => {
    adopt(await fetchSession());
  }, [adopt]);

  const value = useMemo<AuthContext>(
    () => ({
      status,
      user: session?.user ?? null,
      role: session?.user.role ?? null,
      creator: session?.creator ?? null,
      brand: session?.brand ?? null,
      name: session?.creator?.displayName ?? session?.brand?.companyName ?? session?.user.email ?? "",
      login,
      loginWithGoogle,
      signup,
      verifySignup,
      logout,
      reload,
      retry: () => setAttempt((n) => n + 1),
    }),
    [status, session, login, loginWithGoogle, signup, verifySignup, logout, reload],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/** For pages only one role can use. The shell already guarantees someone is signed in. */
export function useRole() {
  const { role } = useAuth();
  return { role, isCreator: role === "CREATOR", isBrand: role === "BRAND" };
}
