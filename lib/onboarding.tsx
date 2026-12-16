"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Role = "CREATOR" | "BRAND";

/** Everything the signup request needs, collected one question at a time. */
export interface OnboardingAnswers {
  // creator
  displayName: string;
  age: string;
  gender: string;
  country: string;
  city: string;
  bio: string;
  referralCode: string;
  // brand
  brandName: string;
  about: string;
  industry: string;
  accountType: string;
  roleInCompany: string;
  websiteUrl: string;
  // shared
  handle: string;
  niches: string[];
  platforms: string[];
  phone: string;
  referralSource: string;
}

const EMPTY: OnboardingAnswers = {
  displayName: "",
  age: "",
  gender: "",
  country: "India",
  city: "",
  bio: "",
  referralCode: "",
  brandName: "",
  about: "",
  industry: "",
  accountType: "BRAND",
  roleInCompany: "",
  websiteUrl: "",
  handle: "",
  niches: [],
  platforms: [],
  phone: "",
  referralSource: "",
};

interface Stored {
  role: Role | null;
  index: number;
  answers: OnboardingAnswers;
}

interface OnboardingContextValue extends Stored {
  setRole: (role: Role) => void;
  setIndex: (index: number) => void;
  set: <K extends keyof OnboardingAnswers>(key: K, value: OnboardingAnswers[K]) => void;
  reset: () => void;
}

// Answers survive a refresh within the tab. Passwords and Google tokens are never stored.
const KEY = "cyc.onboarding";
const Ctx = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Stored>({ role: null, index: 0, answers: EMPTY });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Stored;
        setState({ role: saved.role, index: saved.index, answers: { ...EMPTY, ...saved.answers } });
      }
    } catch {
      /* ignore a corrupt value */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) sessionStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  const setRole = useCallback((role: Role) => setState((s) => ({ ...s, role, index: s.role === role ? s.index : 0 })), []);
  const setIndex = useCallback((index: number) => setState((s) => ({ ...s, index })), []);
  const set = useCallback(<K extends keyof OnboardingAnswers>(key: K, value: OnboardingAnswers[K]) => setState((s) => ({ ...s, answers: { ...s.answers, [key]: value } })), []);
  const reset = useCallback(() => {
    sessionStorage.removeItem(KEY);
    setState({ role: null, index: 0, answers: EMPTY });
  }, []);

  const value = useMemo(() => ({ ...state, setRole, setIndex, set, reset }), [state, setRole, setIndex, set, reset]);
  if (!ready) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useOnboarding() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useOnboarding must be used inside OnboardingProvider");
  return ctx;
}

// ---- Questions, per role -------------------------------------------------

export type Question = {
  key: string;
  title: string;
  hint?: string;
  required: boolean;
  /** Returns an error message, or null when the answer is fine. */
  check?: (a: OnboardingAnswers) => string | null;
} & (
  | { type: "text"; field: keyof OnboardingAnswers; placeholder?: string; inputType?: string }
  | { type: "textarea"; field: keyof OnboardingAnswers; maxLength: number }
  | { type: "choice"; field: keyof OnboardingAnswers; group: string }
  | { type: "multi"; field: "niches" | "platforms"; group: string; max?: number }
  | { type: "wheel"; field: keyof OnboardingAnswers; min: number; max: number; initial: number }
  | { type: "pair" }
);

const min = (field: "brandName" | "roleInCompany", n: number, msg: string) => (a: OnboardingAnswers) => (a[field].trim().length < n ? msg : null);

export const CREATOR_QUESTIONS: Question[] = [
  { key: "referralSource", type: "choice", field: "referralSource", group: "referralSources", title: "How did you hear about us?", required: true, check: (a) => (a.referralSource ? null : "Choose one") },
  { key: "age", type: "wheel", field: "age", min: 13, max: 99, initial: 21, title: "How old are you?", required: true, check: (a) => (Number.isInteger(Number(a.age)) && Number(a.age) >= 13 && Number(a.age) <= 120 ? null : "Enter your age (13 or over)") },
  { key: "gender", type: "choice", field: "gender", group: "genders", title: "How do you identify?", required: true, check: (a) => (a.gender ? null : "Choose one") },
  { key: "niches", type: "multi", field: "niches", group: "niches", max: 5, title: "What do you create about?", hint: "Pick up to 5 niches.", required: true, check: (a) => (a.niches.length ? null : "Pick at least one niche") },
  { key: "platforms", type: "multi", field: "platforms", group: "platforms", title: "Where do you create?", hint: "Pick every platform you post on.", required: true, check: (a) => (a.platforms.length ? null : "Pick at least one platform") },
  { key: "referralCode", type: "text", field: "referralCode", placeholder: "CYC…", title: "Got a referral code?", hint: "Optional. It can only be added now, not later.", required: false, check: (a) => (a.referralCode.trim() && !/^[A-Za-z0-9]{4,32}$/.test(a.referralCode.trim()) ? "Codes are 4 to 32 letters and numbers" : null) },
  { key: "displayName", type: "text", field: "displayName", title: "Almost done. What should we call you?", hint: "Your name as brands will see it.", required: true, check: (a) => (a.displayName.trim().length < 2 ? "Enter your name" : null) },
];

export const BRAND_QUESTIONS: Question[] = [
  { key: "referralSource", type: "choice", field: "referralSource", group: "referralSources", title: "How did you hear about us?", required: true, check: (a) => (a.referralSource ? null : "Choose one") },
  { key: "about", type: "textarea", field: "about", maxLength: 1000, title: "What does your brand do?", required: true, check: (a) => (a.about.trim().length < 5 ? "Tell us a little about the brand" : null) },
  { key: "industry", type: "choice", field: "industry", group: "niches", title: "Which industry are you in?", required: true, check: (a) => (a.industry ? null : "Choose an industry") },
  { key: "accountType", type: "choice", field: "accountType", group: "brandAccountTypes", title: "Are you a brand or an agency?", required: true },
  { key: "platforms", type: "multi", field: "platforms", group: "platforms", title: "Where do you advertise?", hint: "Pick every platform you run campaigns on.", required: true, check: (a) => (a.platforms.length ? null : "Pick at least one platform") },
  { key: "roleInCompany", type: "text", field: "roleInCompany", placeholder: "Founder, Marketing lead…", title: "What's your role there?", required: true, check: min("roleInCompany", 2, "Your role is required") },
  { key: "websiteUrl", type: "text", field: "websiteUrl", inputType: "url", placeholder: "https://", title: "Do you have a website?", hint: "Optional.", required: false, check: (a) => (a.websiteUrl.trim() && !/^https?:\/\/\S+\.\S+/.test(a.websiteUrl.trim()) ? "Start with https://" : null) },
  { key: "brandName", type: "text", field: "brandName", title: "Almost done. What's your brand called?", required: true, check: min("brandName", 2, "Brand name is required") },
];

export const questionsFor = (role: Role) => (role === "CREATOR" ? CREATOR_QUESTIONS : BRAND_QUESTIONS);

const blank = (s: string) => (s.trim() === "" ? undefined : s.trim());

/** Handles are created by us from the name plus a random suffix, never typed by the user. */
export function makeHandle(name: string) {
  const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "").slice(0, 20) || "user";
  return `${base}${Math.floor(1000 + Math.random() * 9000)}`;
}

/** Builds the `profile` object of POST /onboarding/signup from the answers. */
export function buildProfile(role: Role, a: OnboardingAnswers) {
  const handle = makeHandle(role === "CREATOR" ? a.displayName : a.brandName);
  if (role === "CREATOR") {
    return { displayName: blank(a.displayName), handle, age: Number(a.age), gender: a.gender, niches: a.niches, platforms: a.platforms };
  }
  return { brandName: a.brandName.trim(), handle, about: a.about.trim(), industry: a.industry, platforms: a.platforms, roleInCompany: a.roleInCompany.trim(), websiteUrl: blank(a.websiteUrl), accountType: a.accountType };
}
