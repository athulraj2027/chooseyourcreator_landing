"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useMemo, useRef, useState } from "react";
import { bpsToPercent, formatMoney } from "@/lib/format";
import type { LandingSide } from "./parts";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Natural size of the phone in px; it is scaled down to fit shorter screens.
const PHONE_HEIGHT = 680;

// Every [data-item] slides in, one after another, when its screen appears.
function Avatar({ letter, className = "bg-pop-soft text-pop" }: { letter: string; className?: string }) {
  return <span className={`grid size-11 shrink-0 place-items-center rounded-full text-sm font-semibold ${className}`}>{letter}</span>;
}

function Row({ letter, title, detail, end }: { letter: string; title: string; detail: string; end: React.ReactNode }) {
  return (
    <div data-item className="flex items-center gap-3 rounded-2xl bg-wash p-3">
      <Avatar letter={letter} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted">{detail}</span>
      </span>
      <span className="text-xs font-semibold">{end}</span>
    </div>
  );
}

const Button = ({ children }: { children: React.ReactNode }) => (
  <p data-item className="mt-auto rounded-full bg-pop py-3.5 text-center text-sm font-semibold text-white">{children}</p>
);

const HERO = "rounded-3xl bg-linear-to-br from-pop to-pop-dark p-5 text-white shadow-[0_18px_30px_-18px_var(--color-pop)]";

interface Screen { name: string; about: string; body: React.ReactNode }

const BRAND_SCREENS: Screen[] = [
  {
    name: "Campaigns",
    about: "Post a brief, open to all or invite-only.",
    body: (
      <>
        <div data-item className={HERO}>
          <p className="text-xs text-white/70">Open now · Instagram</p>
          <p className="h-display mt-1 text-2xl">Summer skincare launch</p>
          <p className="mt-4 flex items-end justify-between text-xs text-white/80">
            <span>3 of 5 creators</span>
            <span className="h-display text-2xl text-white">₹6,000</span>
          </p>
          <span className="mt-2 block h-2 overflow-hidden rounded-full bg-white/25">
            <span className="block h-full w-3/5 rounded-full bg-white" />
          </span>
        </div>
        <Row letter="C" title="Café opening weekend" detail="1 reel · invite only" end="₹4,000" />
        <Row letter="B" title="Budget phone review" detail="1 video · YouTube" end="₹12,000" />
        <Button>Create campaign</Button>
      </>
    ),
  },
  {
    name: "Applicants",
    about: "Compare followers and rates, then shortlist.",
    body: (
      <>
        <div data-item className="rounded-3xl bg-pop-soft p-5 text-center">
          <Avatar letter="A" className="mx-auto size-16! bg-pop text-xl text-white" />
          <p className="h-display mt-3 text-2xl">Asha</p>
          <p className="text-xs text-muted">Beauty · Kochi</p>
          <p className="mt-4 grid grid-cols-3 divide-x divide-pop/15">
            {[["24k", "followers"], ["6.1%", "engagement"], ["₹6k", "rate"]].map(([value, label]) => (
              <span key={label}>
                <span className="block text-base font-semibold text-pop">{value}</span>
                <span className="block text-[11px] text-muted">{label}</span>
              </span>
            ))}
          </p>
        </div>
        <Row letter="R" title="Rahul" detail="Tech · 58k followers" end="₹14k" />
        <Row letter="M" title="Meera" detail="Food · 9k followers" end="₹3.5k" />
        <Button>Shortlist Asha</Button>
      </>
    ),
  },
  {
    name: "Agreement",
    about: "Deliverables, fee and deadline, signed by both.",
    body: (
      <>
        <div data-item className={HERO}>
          <p className="text-xs text-white/70">Agreed fee</p>
          <p className="h-display mt-1 text-5xl">₹6,000</p>
          <p className="mt-2 text-sm text-white/80">Summer skincare launch</p>
        </div>
        {[["Deliverables", "1 reel, 2 stories"], ["Deadline", "18 January"], ["Revisions", "Up to 2"]].map(([term, value]) => (
          <p data-item key={term} className="flex justify-between border-b border-line px-1 pb-3 text-sm">
            <span className="text-muted">{term}</span>
            <span className="font-semibold">{value}</span>
          </p>
        ))}
        <p data-item className="flex items-center justify-between text-xs font-medium">
          <span className="rounded-full bg-pop-soft px-3 py-1.5 text-pop">✓ Creator signed</span>
          <span className="rounded-full bg-accent/10 px-3 py-1.5 text-accent">Your turn</span>
        </p>
        <Button>Sign agreement</Button>
      </>
    ),
  },
  {
    name: "Chat",
    about: "Talk inside the deal, not in your DMs.",
    body: (
      <>
        <div data-item className="flex items-center gap-3 border-b border-line pb-3">
          <Avatar letter="A" className="bg-pop text-white" />
          <span>
            <span className="block text-sm font-semibold">Asha</span>
            <span className="block text-xs text-muted">Summer skincare launch</span>
          </span>
        </div>
        <p data-item className="max-w-[78%] self-start rounded-3xl rounded-bl-md bg-wash px-4 py-3 text-sm">Draft reel is up 🎬</p>
        <p data-item className="max-w-[78%] self-end rounded-3xl rounded-br-md bg-pop px-4 py-3 text-sm text-white">Love it! Show the product a bit earlier?</p>
        <p data-item className="max-w-[78%] self-start rounded-3xl rounded-bl-md bg-wash px-4 py-3 text-sm">Sure, new cut tonight.</p>
        <p data-item className="mt-auto flex items-center justify-between rounded-full bg-wash py-2 pl-5 pr-2 text-sm text-muted">
          Message
          <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-pop text-white">↑</span>
        </p>
      </>
    ),
  },
  {
    name: "Results",
    about: "Numbers straight from the live post.",
    body: (
      <>
        <div data-item className="py-4 text-center">
          <p className="text-xs text-muted">Live on Instagram</p>
          <p className="h-display mt-1 text-6xl tabular-nums text-pop">48,210</p>
          <p className="mt-1 text-sm text-muted">views</p>
        </div>
        <div data-item className="rounded-3xl bg-pop-soft p-5 text-center">
          <p className="text-sm font-semibold">Asha’s summer skincare reel</p>
          <p className="mt-4 grid grid-cols-3 divide-x divide-pop/15">
            {[["2,904", "likes"], ["186", "comments"], ["412", "shares"]].map(([value, label]) => (
              <span key={label}>
                <span className="block text-base font-semibold text-pop">{value}</span>
                <span className="block text-[11px] text-muted">{label}</span>
              </span>
            ))}
          </p>
        </div>
        <Row letter="A" title="Every piece approved" detail="Payment released to Asha" end="✓" />
        <Button>Review Asha</Button>
      </>
    ),
  },
];

const FEE = 6_000;

/** `bps` is the platform's live commission, so the sample payout always adds up. */
function creatorScreens(bps: number): Screen[] {
  const commission = Math.round((FEE * bps) / 10_000);
  return [
    {
      name: "Discover",
      about: "Open campaigns, with the budget up front.",
      body: (
        <>
          <div data-item className={HERO}>
            <p className="text-xs text-white/70">Glow Co. · Instagram</p>
            <p className="h-display mt-1 text-2xl">Summer skincare launch</p>
            <p className="mt-4 flex items-end justify-between text-xs text-white/80">
              <span>1 reel, 2 stories</span>
              <span className="h-display text-2xl text-white">₹4k to ₹6k</span>
            </p>
          </div>
          <Row letter="C" title="Café opening weekend" detail="1 reel · Instagram" end="₹4,000" />
          <Row letter="B" title="Budget phone review" detail="1 video · YouTube" end="₹12,000" />
          <Row letter="F" title="Festive home makeover" detail="2 videos · Facebook" end="₹10,000" />
          <Button>View campaign</Button>
        </>
      ),
    },
    {
      name: "Apply",
      about: "Name your rate and send a short pitch.",
      body: (
        <>
          <div data-item className="rounded-3xl bg-pop-soft p-5 text-center">
            <p className="text-xs text-muted">Your rate</p>
            <p className="h-display mt-1 text-5xl text-pop">₹6,000</p>
            <p className="mt-2 text-xs text-muted">Budget ₹4,000 to ₹6,000</p>
          </div>
          <div data-item className="rounded-3xl bg-wash p-5">
            <p className="text-xs text-muted">Your pitch</p>
            <p className="mt-1 text-sm leading-6">I make skincare reels in Malayalam for 24k followers. I’d film a 7-day routine.</p>
          </div>
          <Row letter="A" title="Asha" detail="24k followers · 6.1% engagement" end="You" />
          <Button>Send application</Button>
        </>
      ),
    },
    {
      name: "Agreement",
      about: "Deliverables, fee and deadline, signed by both.",
      body: (
        <>
          <div data-item className={HERO}>
            <p className="text-xs text-white/70">Agreed fee</p>
            <p className="h-display mt-1 text-5xl">₹6,000</p>
            <p className="mt-2 text-sm text-white/80">Summer skincare launch</p>
          </div>
          {[["Deliverables", "1 reel, 2 stories"], ["Deadline", "18 January"], ["Revisions", "Up to 2"]].map(([term, value]) => (
            <p data-item key={term} className="flex justify-between border-b border-line px-1 pb-3 text-sm">
              <span className="text-muted">{term}</span>
              <span className="font-semibold">{value}</span>
            </p>
          ))}
          <p data-item className="flex items-center justify-between text-xs font-medium">
            <span className="rounded-full bg-pop-soft px-3 py-1.5 text-pop">✓ Brand signed</span>
            <span className="rounded-full bg-accent/10 px-3 py-1.5 text-accent">Your turn</span>
          </p>
          <Button>Sign agreement</Button>
        </>
      ),
    },
    {
      name: "Chat",
      about: "Talk inside the deal, not in your DMs.",
      body: (
        <>
          <div data-item className="flex items-center gap-3 border-b border-line pb-3">
            <Avatar letter="G" className="bg-pop text-white" />
            <span>
              <span className="block text-sm font-semibold">Glow Co.</span>
              <span className="block text-xs text-muted">Summer skincare launch</span>
            </span>
          </div>
          <p data-item className="max-w-[78%] self-end rounded-3xl rounded-br-md bg-pop px-4 py-3 text-sm text-white">Draft reel is up 🎬</p>
          <p data-item className="max-w-[78%] self-start rounded-3xl rounded-bl-md bg-wash px-4 py-3 text-sm">Love it! Show the product a bit earlier?</p>
          <p data-item className="max-w-[78%] self-end rounded-3xl rounded-br-md bg-pop px-4 py-3 text-sm text-white">Sure, new cut tonight.</p>
          <p data-item className="mt-auto flex items-center justify-between rounded-full bg-wash py-2 pl-5 pr-2 text-sm text-muted">
            Message
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-pop text-white">↑</span>
          </p>
        </>
      ),
    },
    {
      name: "Payout",
      about: "Work approved, money in your bank.",
      body: (
        <>
          <div data-item className={HERO}>
            <p className="text-xs text-white/70">Paid to your bank</p>
            <p className="h-display mt-1 text-5xl">{formatMoney(FEE - commission)}</p>
            <p className="mt-2 text-sm text-white/80">Summer skincare launch</p>
          </div>
          {[["Agreed fee", formatMoney(FEE)], [`Commission at ${bpsToPercent(bps)}`, `− ${formatMoney(commission)}`]].map(([term, value]) => (
            <p data-item key={term} className="flex justify-between border-b border-line px-1 pb-3 text-sm">
              <span className="text-muted">{term}</span>
              <span className="font-semibold">{value}</span>
            </p>
          ))}
          <div data-item className="rounded-3xl bg-pop-soft p-5">
            <p className="tracking-widest text-accent" aria-label="Five stars">★★★★★</p>
            <p className="mt-1 text-sm font-medium leading-6">“Delivered early and followed the brief.”</p>
            <p className="mt-2 text-xs font-semibold text-pop">Glow Co.</p>
          </div>
          <Button>Review Glow Co.</Button>
        </>
      ),
    },
  ];
}

/** Both sides have this many screens. */
const COUNT = 5;

export function ProductPreview({ side, bps }: { side: LandingSide; bps: number }) {
  const screens = useMemo(() => (side === "brand" ? BRAND_SCREENS : creatorScreens(bps)), [side, bps]);
  const [index, setIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const root = useRef<HTMLElement>(null);
  const screen = screens[index]!;

  // Keep the whole demo on one screen: shrink the phone when the window is short.
  useEffect(() => {
    const fit = () => {
      const reserved = window.innerWidth >= 768 ? 110 : 180;
      setScale(Math.max(0.55, Math.min(1, (window.innerHeight - reserved) / PHONE_HEIGHT)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // The section stays pinned while scrolling; scroll position picks the screen.
  useGSAP(
    () => {
      const bars = gsap.utils.toArray<HTMLElement>("[data-bar]");
      const update = (progress: number) => {
        setIndex(Math.min(COUNT - 1, Math.floor(progress * COUNT)));
        // Each heading has its own bar, filling while that screen is showing.
        bars.forEach((bar) => {
          const fill = Math.min(1, Math.max(0, progress * COUNT - Number(bar.dataset.bar)));
          bar.style.scale = `${fill} 1`;
        });
      };
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => update(self.progress),
        onRefresh: (self) => update(self.progress),
      });
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-item]", { autoAlpha: 0, y: 44, scale: 0.92, duration: 0.6, ease: "back.out(1.5)", stagger: 0.07 });
      gsap.from("[data-title]", { autoAlpha: 0, x: -24, duration: 0.45, ease: "power3.out" });
      gsap.fromTo("[data-phone]", { rotateY: -14, transformPerspective: 1200 }, { rotateY: 0, duration: 0.9, ease: "elastic.out(1, 0.6)" });
    },
    { scope: root, dependencies: [index], revertOnUpdate: true },
  );

  return (
    // One screen of height for the pinned view, plus 70% of a screen of scrolling per step.
    <section ref={root} aria-label="Product preview" className="relative" style={{ height: `${100 + COUNT * 70}svh` }}>
      <div className="sticky top-0 flex h-svh items-center overflow-hidden px-5 pb-3 pt-[76px]">
        <div className="mx-auto grid w-full max-w-[1000px] items-center gap-4 md:grid-cols-[1fr_auto] md:gap-16">
          <div>
            <p className="mb-7 hidden font-hand text-2xl font-bold text-accent md:block">See it in action</p>
            <ol className="hidden space-y-6 md:block">
              {screens.map((item, i) => {
                const on = i === index;
                return (
                  <li key={item.name} aria-current={on ? "step" : undefined}>
                    <span
                      className={`h-display block origin-left text-[clamp(1.75rem,5.5svh,3rem)] leading-none transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                        on ? "translate-x-2 text-ink" : "scale-90 text-ink/20"
                      }`}
                    >
                      {item.name}
                    </span>
                    <span className={`grid transition-all duration-500 ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                      <span className="overflow-hidden pl-2">
                        <span className="mt-2 block text-sm text-muted">{item.about}</span>
                        <span className="mt-3 block h-1 w-40 overflow-hidden rounded-full bg-line">
                          <span data-bar={i} className="block h-full origin-left scale-x-0 bg-pop" />
                        </span>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
            {/* Phones: just the current heading and a progress row. */}
            <div className="text-center md:hidden">
              <p data-title className="h-display text-2xl">{screen.name}</p>
              <span className="mx-auto mt-2 flex w-40 gap-1.5">
                {screens.map((item, i) => (
                  <span key={item.name} className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                    <span data-bar={i} className="block h-full origin-left scale-x-0 bg-pop" />
                  </span>
                ))}
              </span>
            </div>
          </div>

          <div className="light-scope mx-auto w-[340px] max-w-full" style={{ zoom: scale }}>
            <div data-phone className="relative">
              {/* Side buttons */}
              <span aria-hidden="true" className="absolute -left-[3px] top-28 h-9 w-1 rounded-l bg-ink" />
              <span aria-hidden="true" className="absolute -left-[3px] top-44 h-14 w-1 rounded-l bg-ink" />
              <span aria-hidden="true" className="absolute -right-[3px] top-36 h-20 w-1 rounded-r bg-ink" />
              <div className="rounded-[3.25rem] bg-ink p-2.5 dark:ring-1 dark:ring-white/25 shadow-[0_45px_80px_-35px_rgb(0_0_0/0.55)]">
                <div className="flex h-[660px] flex-col overflow-hidden rounded-[2.65rem] bg-white">
                  {/* Status bar and Dynamic Island */}
                  <div aria-hidden="true" className="relative flex h-12 shrink-0 items-center justify-between px-7 text-xs font-semibold">
                    <span>9:41</span>
                    <span className="absolute left-1/2 top-2.5 h-7 w-24 -translate-x-1/2 rounded-full bg-ink" />
                    <span className="h-2.5 w-5 rounded-[3px] border border-ink p-px">
                      <span className="block h-full w-3/4 rounded-[1px] bg-ink" />
                    </span>
                  </div>
                  <div className="flex shrink-0 items-baseline justify-between px-5 pb-4 pt-3">
                    <p data-title className="h-display text-3xl">{screen.name}</p>
                    <p className="text-[11px] text-muted">Sample data</p>
                  </div>
                  <div key={screen.name} className="flex min-h-0 flex-1 flex-col gap-3 px-5 pb-3">{screen.body}</div>
                  <span aria-hidden="true" className="mx-auto mb-2 h-1 w-28 shrink-0 rounded-full bg-ink" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
