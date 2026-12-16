import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Handshake, LogIn, Plus, Sparkles } from "lucide-react";
import { Fragment } from "react";
import { Compare } from "@/components/Compare";
import { Features } from "@/components/Features";
import { HeroScene } from "@/components/HeroScene";
import { HowItWorks } from "@/components/HowItWorks";
import { Island } from "@/components/Island";
import { Motion } from "@/components/Motion";
import { Problem } from "@/components/Problem";
import { ProductPreview } from "@/components/ProductPreview";
import { ThemeToggle } from "@/components/ThemeToggle";
import { stepImages } from "@/lib/step-images";

const SIDES = [
  {
    who: "For creators",
    title: "Get paid work, not “exposure”",
    points: ["Apply to open campaigns or receive invites", "Name your own rate when you apply", "Know the deliverables before you film", "Build reviews that travel with you"],
  },
  {
    who: "For brands",
    title: "Know who you're hiring",
    points: ["Post once and let creators come to you", "Invite the creators you already want", "Approve content before it goes live", "Keep every campaign in one dashboard"],
  },
];

const FAQS = [
  ["What is ChooseYourCreator?", "A marketplace where brands run creator campaigns: applications and invites, agreements, deliverables, chat and reviews in one place."],
  ["Is it live?", "Yes. Create a free account as a creator or a brand and start in minutes."],
  ["Does it cost anything to sign up?", "No. Creating an account is free. Brands can pick a paid plan later for higher limits."],
  ["Which platforms do you support?", "We're building for Instagram, YouTube and Facebook campaigns."],
  ["Do I need a huge following?", "No. Creators of any size can sign up. Individual campaigns may set their own criteria."],
];

function Logo() {
  return (
    <a href="#top" className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
      <Image src="/logo.png" alt="" width={45} height={44} priority className="dark:rounded-full dark:bg-white dark:p-1" />
      ChooseYourCreator
    </a>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 font-hand text-2xl font-bold text-accent">{children}</p>;
}

export default function Home() {
  return (
    <div id="top">
      <Motion />
      <Island />
      {/* Phones: a round button in the corner, like the iPhone lock screen's camera. */}
      <ThemeToggle className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-20 size-14 bg-black/55 text-white shadow-lg ring-1 ring-white/20 backdrop-blur-md active:scale-90 sm:hidden" />

      <main>
        <section className="relative flex min-h-svh flex-col items-center justify-center border-b border-line px-5 pt-[68px] text-center">
          <div aria-hidden="true" className="dots absolute inset-0" />
          <HeroScene />
          <div className="relative w-full">
            <p data-hero className="card mb-6 inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium">
              <span className="size-1.5 rounded-full bg-accent" /> Now open: sign up free
            </p>
            <h1 className="h-display mx-auto max-w-3xl text-[2.6rem] leading-[1.05] sm:text-7xl">
              <span data-hero className="inline-block">Stop</span>{" "}
              <span data-hero className="inline-block">running</span>{" "}
              <span data-hero aria-hidden="true" className="card mx-1 inline-grid size-[0.95em] -rotate-6 place-items-center align-[-0.12em] shadow-md">
                <Handshake className="size-[55%] text-brand" strokeWidth={2} />
              </span>{" "}
              {["brand", "deals", "out", "of", "your"].map((word) => (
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
            <p data-hero className="mx-auto mt-6 max-w-xl text-lg leading-7 tracking-tight text-muted sm:text-xl">
              Find the right creator or your next campaign, put the deal in writing, and track it from first message to final review.
            </p>
          </div>
        </section>

        <Problem />
        <ProductPreview />

        <HowItWorks images={stepImages()} />

        <Features />
        <Compare />

        <section id="who" className="shell grid scroll-mt-16 gap-5 px-5 py-16 sm:px-8 md:grid-cols-2">
          {SIDES.map((side) => (
            <div data-reveal key={side.who} className="rounded-[2.5rem] bg-wash px-6 py-10 sm:px-10">
              <Eyebrow><Sparkles className="mr-1.5 inline size-5 align-[-0.2em]" aria-hidden="true" />{side.who}</Eyebrow>
              <h2 className="h-display text-3xl">{side.title}</h2>
              <ul data-stagger className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
                {side.points.map((point) => (
                  <li key={point} className="flex gap-3 py-3.5 text-sm">
                    <BadgeCheck className="size-5 shrink-0 text-brand" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section id="faq" className="shell grid scroll-mt-16 gap-8 px-5 py-16 sm:px-8 md:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="h-display text-3xl leading-tight">Frequently asked <br />questions</h2>
          </div>
          <div data-stagger className="divide-y divide-line border-y border-line">
            {FAQS.map(([question, answer]) => (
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
          <h2 data-reveal className="h2 mx-auto max-w-2xl">Make your next collab your <span className="mark">easiest</span> one</h2>
          <p className="mx-auto mb-8 mt-4 max-w-md text-muted">Join the brands and creators doing deals properly.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
                <Link href="/signup" className="btn-primary inline-flex items-center gap-2 rounded-full px-8 py-4 text-base">Get started <ArrowRight className="size-4" aria-hidden="true" /></Link>
                <Link href="/login" className="btn-ghost inline-flex items-center gap-2 rounded-full px-8 py-4 text-base"><LogIn className="size-4" aria-hidden="true" /> Log in</Link>
              </div>
        </section>
      </main>

      <footer className="max-sm:pb-20">
        <div className="shell">
          <div data-reveal className="light-scope mx-5 rounded-[2.5rem] dark:ring-1 dark:ring-white/15 bg-linear-to-br from-ink to-black px-6 py-10 text-white sm:mx-8 sm:px-10">
            <p className="h-display text-3xl">Choose your creator. <br />Put it in writing.</p>
          </div>
          <div className="flex flex-col gap-4 px-6 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <Logo />
            <div className="flex items-center gap-4">
              <p>© {new Date().getFullYear()} ChooseYourCreator</p>
              <ThemeToggle className="max-sm:hidden" />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
