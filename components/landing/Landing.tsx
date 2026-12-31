import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Handshake, LogIn, Plus, Sparkles } from "lucide-react";
import { Fragment, ViewTransition } from "react";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/format";
import { Compare } from "./Compare";
import { Features } from "./Features";
import { HeroScene } from "./HeroScene";
import { HowItWorks } from "./HowItWorks";
import { Island } from "./Island";
import { Motion } from "./Motion";
import { BRANDS_PATH, CREATORS_PATH, Eyebrow, Logo, type LandingSide } from "./parts";
import { Problem } from "./Problem";
import { ProductPreview } from "./ProductPreview";

export interface LandingCard { eyebrow: string; title: string; points: readonly string[] }

const COPY = {
  brand: {
    headline: ["creator", "campaigns", "out", "of", "your"],
    cta: "Post a campaign",
    closing: "Make your next campaign your",
    footer: "Choose your creator.",
    other: { href: CREATORS_PATH, question: "Are you a creator?", label: "For creators" },
  },
  creator: {
    headline: ["brand", "deals", "out", "of", "your"],
    cta: "Create your profile",
    closing: "Make your next collab your",
    footer: "Choose your next deal.",
    other: { href: BRANDS_PATH, question: "Hiring creators?", label: "For brands" },
  },
} as const;

const TEXT_LINK = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

/**
 * The one design behind both landing pages. Only the words and the `extra` section (prices for brands,
 * payout for creators) differ, so a change here reaches both sides.
 */
export function Landing({ side, badge, intro, cards, extra, faqs, closing, bps }: {
  side: LandingSide;
  badge: string;
  intro: string;
  cards: readonly LandingCard[];
  extra: React.ReactNode;
  faqs: readonly (readonly [string, string])[];
  closing: string;
  /** The platform's standard commission. */
  bps: number;
}) {
  const copy = COPY[side];
  const signup = `/signup/${side}`;
  const login = `/login/${side}`;

  return (
    <ViewTransition enter="vt-in" exit="vt-out" default="none">
      <div id="top">
        <Motion />
        <Island side={side} />

        <main>
          <section className="relative flex min-h-svh flex-col items-center justify-center border-b border-line px-5 pt-[68px] text-center">
            <div aria-hidden="true" className="dots absolute inset-0" />
            <HeroScene />
            <div className="relative w-full">
              <p data-hero className="card mb-6 inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium">
                <span className="size-1.5 rounded-full bg-accent" /> {badge}
              </p>
              <h1 className={cn("h-display mx-auto text-[2.6rem] leading-[1.05] sm:text-7xl", side === "brand" ? "max-w-4xl" : "max-w-3xl")}>
                <span data-hero className="inline-block">Stop</span>{" "}
                <span data-hero className="inline-block">running</span>{" "}
                <span data-hero aria-hidden="true" className="card mx-1 inline-grid size-[0.95em] -rotate-6 place-items-center align-[-0.12em] shadow-md">
                  <Handshake className="size-[55%] text-brand" strokeWidth={2} />
                </span>{" "}
                {copy.headline.map((word) => (
                  <Fragment key={word}>
                    <span data-hero className="inline-block">{word}</span>{" "}
                  </Fragment>
                ))}
                <span data-hero className="relative inline-block">
                  <span className="text-accent">DMs</span>
                  <svg aria-hidden="true" viewBox="0 0 120 14" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full text-ink">
                    <path d="M3 10C28 3 52 12 78 6s28 0 39 2" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                  </svg>
                </span>
              </h1>
              <p data-hero className="mx-auto mt-6 max-w-xl text-lg leading-7 tracking-tight text-muted sm:text-xl">{intro}</p>
              <Link data-hero href={signup} className="btn-primary mt-6 inline-flex min-h-11 items-center gap-1.5 rounded-full !px-5 !py-2 text-sm">
                {copy.cta} <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <p data-hero className="mt-3 flex flex-wrap items-center justify-center gap-x-5 text-sm text-muted">
                <Link href={login} className={TEXT_LINK}>Log in</Link>
                <Link href={copy.other.href} className={TEXT_LINK}>{copy.other.question}</Link>
              </p>
            </div>
          </section>

          <Problem side={side} />
          <ProductPreview side={side} bps={bps} />
          <HowItWorks side={side} />
          <Features side={side} />
          <Compare side={side} />

          <section id="who" className="shell grid scroll-mt-16 gap-5 px-5 py-16 sm:px-8 md:grid-cols-2">
            {cards.map((card) => (
              <div data-reveal key={card.eyebrow} className="rounded-[2.5rem] bg-wash px-6 py-10 sm:px-10">
                <Eyebrow><Sparkles className="mr-1.5 inline size-5 align-[-0.2em]" aria-hidden="true" />{card.eyebrow}</Eyebrow>
                <h2 className="h-display text-3xl">{card.title}</h2>
                <ul data-stagger className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
                  {card.points.map((point) => (
                    <li key={point} className="flex gap-3 py-3.5 text-sm">
                      <BadgeCheck className="size-5 shrink-0 text-brand" aria-hidden="true" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          {extra}

          <section id="faq" className="shell grid scroll-mt-16 gap-8 px-5 py-16 sm:px-8 md:grid-cols-[1fr_1.4fr]">
            <div>
              <h2 className="h-display text-3xl leading-tight">Frequently asked <br />questions</h2>
            </div>
            <div data-stagger className="divide-y divide-line border-y border-line">
              {faqs.map(([question, answer]) => (
                <details key={question} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-medium">
                    {question}
                    <Plus aria-hidden="true" className="size-5 shrink-0 text-muted transition-transform duration-300 group-open:rotate-45" />
                  </summary>
                  <p className="pb-4 text-sm leading-6 text-muted">{answer}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="mx-auto mb-10 w-[calc(100%-2.5rem)] max-w-[1056px] rounded-[2.5rem] bg-wash px-5 py-20 text-center">
            <Image src="/logo.png" alt="" width={123} height={120} className="bob mx-auto mb-4 dark:rounded-full dark:bg-white dark:p-3" />
            <h2 data-reveal className="h2 mx-auto max-w-2xl">{copy.closing} <span className="mark">easiest</span> one</h2>
            <p className="mx-auto mb-8 mt-4 max-w-md text-muted">{closing}</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link href={signup} className="btn-primary inline-flex items-center gap-2 rounded-full px-8 py-4 text-base max-sm:w-full">{copy.cta} <ArrowRight className="size-4" aria-hidden="true" /></Link>
              <Link href={login} className="btn-ghost inline-flex items-center gap-2 rounded-full px-8 py-4 text-base max-sm:w-full"><LogIn className="size-4" aria-hidden="true" /> Log in</Link>
            </div>
          </section>
        </main>

        <footer className="pb-[env(safe-area-inset-bottom)]">
          <div className="shell">
            <div data-reveal className="light-scope mx-5 rounded-[2.5rem] bg-linear-to-br from-ink to-black px-6 py-10 text-white dark:ring-1 dark:ring-white/15 sm:mx-8 sm:px-10">
              <p className="h-display text-3xl">{copy.footer} <br />Put it in writing.</p>
            </div>
            <div className="flex flex-col gap-4 px-6 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <Logo href="#top" />
              <div className="flex items-center gap-4">
                <Link href={copy.other.href} className={TEXT_LINK}>{copy.other.label}</Link>
                <p>© {new Date().getFullYear()} ChooseYourCreator</p>
                <ThemeToggle className="max-sm:hidden" />
              </div>
            </div>
            <div className="border-t border-line px-6 py-3 text-sm text-muted sm:px-8">
              <LegalLinks />
            </div>
          </div>
        </footer>
      </div>
    </ViewTransition>
  );
}
