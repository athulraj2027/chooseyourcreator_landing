"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useRef } from "react";
import type { LandingSide } from "./parts";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** The line everyone has heard or sent, and what replaces it. */
const SWAPS: Record<LandingSide, { stage: string; old: string; win: string; detail: string }[]> = {
  brand: [
    { stage: "Find", old: "“Hi, collab? 👀” × 100", win: "Post once. They come to you.", detail: "Or search creators by niche and platform." },
    { stage: "Price", old: "“DM for rates”", win: "The rate is right there.", detail: "Creators name it when they apply." },
    { stage: "Choose", old: "“Send insights screenshot pls”", win: "Compare at a glance.", detail: "Followers, engagement and rate, side by side." },
    { stage: "Agree", old: "“Done 👍”", win: "Signed. By both of you.", detail: "Fee, deadline and usage rights in one agreement." },
    { stage: "Pay", old: "“Full advance only, sir”", win: "Held until you approve.", detail: "Your payment is released once every piece is approved." },
    { stage: "Deliver", old: "final_v7_REAL_final.mp4", win: "One thread of drafts.", detail: "Every change and approval, in order." },
    { stage: "Chat", old: "Briefs between memes and family", win: "Work stays at work.", detail: "Every deal gets its own chat." },
    { stage: "Results", old: "“Will send the views tomorrow”", win: "Straight from the platform.", detail: "Views, likes and comments, kept up to date." },
  ],
  creator: [
    { stage: "Find", old: "“Hi, do you do collabs?” × 100", win: "Open campaigns, in one list.", detail: "Pick the ones that fit you, or get invited." },
    { stage: "Price", old: "“What’s your best price?”", win: "You name your rate.", detail: "Send it with your pitch when you apply." },
    { stage: "Prove", old: "“Send insights screenshot pls”", win: "Your numbers speak for you.", detail: "Followers and engagement from your connected account." },
    { stage: "Agree", old: "“Done 👍”", win: "Signed. By both of you.", detail: "Fee, deadline and usage rights in one agreement." },
    { stage: "Pay", old: "“Payment next week pakka”", win: "Funded before you film.", detail: "On paid deals the brand pays in first and the money is held." },
    { stage: "Revise", old: "“Just one small change 🙂”", win: "“Small changes” have a limit.", detail: "The number of rounds is agreed up front." },
    { stage: "Chat", old: "Briefs between memes and family", win: "Work stays at work.", detail: "Every deal gets its own chat." },
    { stage: "Review", old: "“We’ll tag you, promise”", win: "Good work follows you.", detail: "Two-way reviews, hidden until both sides submit." },
  ],
};

const COPY = {
  brand: { eyebrow: "Same campaign, two very different weeks", title: ["Less chasing.", "More launching."] },
  creator: { eyebrow: "Same collab, two very different weeks", title: ["Less chasing.", "More creating."] },
} as const;

function Mark({ yes }: { yes: boolean }) {
  return (
    <span className={`grid size-7 shrink-0 place-items-center rounded-full text-white ${yes ? "bg-pop" : "bg-accent"}`}>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={yes ? "m5 13 4 4 10-10" : "M7 7l10 10M17 7 7 17"} />
      </svg>
    </span>
  );
}

const ROW = "grid items-center gap-2 md:grid-cols-[1fr_6rem_1.15fr] md:gap-4";

export function Compare({ side }: { side: LandingSide }) {
  const { eyebrow, title } = COPY[side];
  const root = useRef<HTMLElement>(null);

  // As each row arrives: the old line shows up, gets crossed out, and the payoff lands.
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.utils.toArray<HTMLElement>("[data-swap]").forEach((row) => {
        const q = gsap.utils.selector(row);
        gsap
          .timeline({ scrollTrigger: { trigger: row, start: "top 82%", once: true } })
          .from(q("[data-old]"), { autoAlpha: 0, x: -50, rotate: -6, duration: 0.45, ease: "back.out(1.6)" })
          .fromTo(q("[data-strike]"), { backgroundSize: "0% 2px" }, { backgroundSize: "100% 2px", duration: 0.35, ease: "power2.inOut" }, "+=0.15")
          .from(q("[data-stage]"), { autoAlpha: 0, scale: 0, duration: 0.3, ease: "back.out(2)" }, "<0.1")
          .from(q("[data-win]"), { autoAlpha: 0, x: 70, scale: 0.85, duration: 0.55, ease: "back.out(1.8)" }, "<0.1");
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="compare" className="shell scroll-mt-16 overflow-x-clip px-5 py-24 sm:px-8">
      <div data-reveal className="mb-14 text-center">
        <p className="mb-2 font-hand text-2xl font-bold text-accent">{eyebrow}</p>
        <h2 className="h-display text-balance text-5xl leading-[1.02] sm:text-7xl">
          {title[0]}
          <br />
          {title[1]}
        </h2>
      </div>

      <div aria-hidden="true" className={`${ROW} mb-4 hidden text-sm font-semibold md:grid`}>
        <span className="pr-2 text-right text-muted">In the DMs</span>
        <span />
        <span className="pl-2">With ChooseYourCreator</span>
      </div>

      <ul className="space-y-7 md:space-y-4">
        {SWAPS[side].map(({ stage, old, win, detail }) => (
          <li key={stage} data-swap className={ROW}>
            <p className="order-first text-center md:order-2">
              <span data-stage className="inline-block rounded-full border border-line px-3 py-1 text-xs font-semibold">{stage}</span>
            </p>
            <div data-old className="flex items-center gap-3 justify-self-start md:order-1 md:flex-row-reverse md:justify-self-end">
              <Mark yes={false} />
              <p className="rounded-3xl rounded-bl-md bg-brand-soft px-5 py-3 text-base text-muted md:rounded-bl-3xl md:rounded-br-md">
                <span className="sr-only">In the DMs: </span>
                <span data-strike className="box-decoration-clone bg-[linear-gradient(var(--color-accent),var(--color-accent))] bg-[length:100%_2px] bg-[position:0_55%] bg-no-repeat">
                  {old}
                </span>
              </p>
            </div>
            <div data-win className="md:order-3">
              <div className="flex items-center gap-4 rounded-[2rem] bg-ink p-4 text-on-ink shadow-[0_20px_35px_-22px_rgb(0_0_0/0.6)] transition-transform duration-300 hover:-rotate-1 hover:scale-[1.03] sm:px-5">
                <Mark yes />
                <p>
                  <span className="sr-only">With ChooseYourCreator: </span>
                  <span className="h-display block text-xl leading-tight sm:text-2xl">{win}</span>
                  <span className="mt-1 block text-sm text-on-ink/65">{detail}</span>
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <p data-reveal className="mt-14 text-center">
        <Link href={`/signup/${side}`} className="btn-primary rounded-full px-8 py-4 text-base">Stop chasing, get started</Link>
      </p>
    </section>
  );
}
