"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, useState } from "react";
import { ChatScreenshot, type Chat } from "./ChatScreenshot";
import type { LandingSide } from "./parts";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface Shot extends Chat {
  verdict: string;
}

/** Where each one lands: a pile on small screens, scattered on large ones. */
const PLACES = [
  { place: "left-0 top-0 lg:left-0 lg:top-10", tilt: -9 },
  { place: "right-0 top-8 lg:right-auto lg:left-[19%] lg:top-52", tilt: 6 },
  { place: "left-[25%] top-[180px] md:top-[230px] lg:left-[38.5%] lg:top-0", tilt: -4 },
  { place: "left-0 top-[370px] md:top-[470px] lg:left-[57%] lg:top-56", tilt: -7 },
  { place: "right-0 top-[400px] md:top-[500px] lg:right-0 lg:top-12", tilt: 9 },
];

// Invented examples. The person holding the phone is "me".
const SHOTS: Record<LandingSide, Shot[]> = {
  brand: [
    {
      name: "Some Creator",
      app: "instagram",
      time: "20:07",
      status: "Delivered",
      verdict: "Paid. No post.",
      lines: [
        ["day", "Day 1"],
        ["me", "Hi! Up for a paid reel?"],
        ["them", "Yes!! Send ₹5,000 advance"],
        ["me", "Sent ✅"],
        ["day", "Day 6"],
        ["me", "When is it going up?"],
        ["them", "Tomorrow for sure 🙏"],
        ["day", "Day 20"],
        ["me", "Hello??"],
      ],
    },
    {
      name: "Some Creator",
      app: "whatsapp",
      time: "10:32",
      status: "last seen recently",
      verdict: "Stats from 2023.",
      lines: [
        ["me", "Can you share your insights?"],
        ["them", "Sure! 2 lakh views per reel 🔥"],
        ["me", "This screenshot says 2023"],
        ["them", "It's the same only"],
        ["me", "And the last 30 days?"],
        ["them", "App is not loading 😅"],
      ],
    },
    {
      name: "Some Creator",
      app: "instagram",
      time: "14:30",
      status: "Seen",
      verdict: "Nothing in writing.",
      lines: [
        ["me", "The reel doesn't show our product"],
        ["them", "You never said that"],
        ["me", "I did, on the call"],
        ["them", "Which call?"],
        ["me", "Can you edit it?"],
        ["them", "Editing is extra charge"],
      ],
    },
    {
      name: "Some Creator",
      app: "whatsapp",
      time: "21:14",
      status: "online",
      verdict: "New price on shoot day.",
      lines: [
        ["day", "Monday"],
        ["them", "₹6,000 works for me 👍"],
        ["me", "Great, see you Friday!"],
        ["day", "Friday"],
        ["them", "Hi, it will be ₹15,000 now"],
        ["me", "We agreed on ₹6,000?"],
        ["them", "That was without editing 🙂"],
      ],
    },
    {
      name: "Some Creator",
      app: "instagram",
      time: "08:45",
      status: "Seen",
      verdict: "Live for one day.",
      lines: [
        ["me", "The reel is gone from your page?"],
        ["them", "Yes, I archived it"],
        ["me", "It was up for a day 😶"],
        ["them", "It didn't match my feed"],
        ["me", "We paid for a post"],
        ["them", "And I posted 🙂"],
      ],
    },
  ],
  creator: [
    {
      name: "Some Brand",
      app: "instagram",
      time: "11:42",
      status: "Seen",
      verdict: "“Exposure” isn't rent.",
      lines: [
        ["day", "Monday"],
        ["them", "Hii! Love your page 😍 Collab?"],
        ["me", "Sure! What's the budget?"],
        ["them", "We'll send free product"],
        ["them", "+ great exposure ✨"],
        ["me", "And the payment?"],
        ["them", "This IS the payment 😊"],
      ],
    },
    {
      name: "Some Brand",
      app: "whatsapp",
      time: "09:15",
      status: "Seen 23 days ago",
      verdict: "Posted. Never paid.",
      lines: [
        ["day", "12 Oct"],
        ["me", "Reel is live! When do I get paid?"],
        ["them", "Next week pakka 👍"],
        ["day", "28 Oct"],
        ["me", "Hi, just following up 🙂"],
        ["them", "Accounts team is on it"],
        ["day", "19 Nov"],
        ["me", "Hello?"],
      ],
    },
    {
      name: "Some Brand",
      app: "instagram",
      time: "18:20",
      status: "Seen",
      verdict: "A reel. Now it's an ad.",
      lines: [
        ["me", "Hey, why is my reel running as an ad?"],
        ["them", "It's doing so well!! 🔥"],
        ["me", "We agreed on one organic post"],
        ["them", "It's still your post only na"],
        ["me", "Ads cost extra…"],
        ["them", "Think of the reach 🙌"],
      ],
    },
    {
      name: "Some Brand",
      app: "whatsapp",
      time: "23:58",
      status: "Typing…",
      verdict: "The 9th “small change”.",
      lines: [
        ["them", "Looks great!! Just one small change"],
        ["me", "Done ✅"],
        ["them", "Can we reshoot outside?"],
        ["me", "That wasn't in the plan…"],
        ["them", "And 2 extra stories"],
        ["them", "Same budget only 🙂"],
        ["me", "😶"],
      ],
    },
    {
      name: "Some Brand",
      app: "instagram",
      time: "16:05",
      status: "Delivered",
      verdict: "Filmed it. Got ghosted.",
      lines: [
        ["day", "Day 1"],
        ["them", "We need the draft by tomorrow!!"],
        ["me", "On it 🎬"],
        ["day", "Day 2"],
        ["me", "Here's the draft!"],
        ["day", "Day 9"],
        ["me", "Any feedback?"],
        ["day", "Day 21"],
        ["me", "Hello??"],
      ],
    },
  ],
};

export function Problem({ side }: { side: LandingSide }) {
  const shots = SHOTS[side];
  const root = useRef<HTMLElement>(null);

  // The screenshots get tossed onto the page.
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-toss]", {
        autoAlpha: 0,
        y: -90,
        scale: 1.25,
        rotate: (i) => (i % 2 ? 18 : -18),
        duration: 0.7,
        ease: "back.out(1.4)",
        stagger: 0.16,
        clearProps: "transform,translate,rotate,scale,opacity,visibility",
        scrollTrigger: { trigger: "[data-pile]", start: "top 75%", once: true },
      });
    },
    { scope: root },
  );

  const [open, setOpen] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);

  const show = (i: number) => {
    const next = (i + shots.length) % shots.length;
    // As large as the window allows, leaving room for the controls.
    setZoom(Math.min(1.5, (window.innerHeight - 170) / 540, (window.innerWidth - 32) / 260));
    setOpen(next);
    if (!dialog.current!.open) dialog.current!.showModal();
  };

  useGSAP(
    () => {
      if (open === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-big]", { autoAlpha: 0, scale: 0.6, rotate: PLACES[open]!.tilt, duration: 0.5, ease: "back.out(1.6)" });
    },
    { scope: root, dependencies: [open], revertOnUpdate: true },
  );

  const current = open === null ? null : shots[open]!;

  return (
    <section ref={root} id="problem" className="mx-auto max-w-[1100px] overflow-x-clip px-5 py-24">
      <div data-reveal className="text-center">
        <p className="mb-2 font-hand text-2xl font-bold text-accent">Sound familiar?</p>
        <h2 className="h-display text-4xl leading-[1.05] sm:text-6xl">We&apos;ve all had this chat</h2>
        <p className="mt-4 text-sm text-muted">Tap a screenshot to open it.</p>
      </div>

      <ul data-pile className="relative mx-auto mt-10 h-[720px] max-w-[360px] [--z:0.6] md:h-[940px] md:max-w-[500px] md:[--z:0.82] lg:mx-10 lg:h-[760px] lg:max-w-none lg:[--z:0.9]">
        {shots.map((shot, i) => (
          <li
            key={shot.verdict}
            className={`shot-slot absolute w-[calc(250px*var(--z))] ${PLACES[i]!.place}`}
            style={{ "--tilt": `${PLACES[i]!.tilt}deg` } as React.CSSProperties}
          >
            <div data-toss>
              <figure className="shot">
                <div className="shot-phone [zoom:var(--z)]">
                  <ChatScreenshot chat={shot} />
                </div>
                <figcaption className="h-display relative mx-auto -mt-3 w-max max-w-full -rotate-3 rounded-lg border-2 border-accent bg-surface px-2 py-1 text-[11px] text-accent shadow-md lg:text-sm">
                  {shot.verdict}
                </figcaption>
              </figure>
            </div>
            <button type="button" onClick={() => show(i)} aria-label={`Open chat: ${shot.verdict}`} className="absolute inset-0 cursor-zoom-in" />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-xs text-muted">Illustrative chats, not real conversations.</p>

      <dialog
        ref={dialog}
        aria-label="Chat screenshot"
        onClose={() => setOpen(null)}
        onClick={(event) => event.target === event.currentTarget && dialog.current!.close()}
        onKeyDown={(event) => {
          if (open === null) return;
          if (event.key === "ArrowRight") show(open + 1);
          if (event.key === "ArrowLeft") show(open - 1);
        }}
        className="m-auto bg-transparent p-0 text-center backdrop:bg-black/75 backdrop:backdrop-blur-sm"
      >
        {current && (
          <div className="flex flex-col items-center gap-3 p-2">
            <div data-big>
              <div style={{ zoom }}>
                <ChatScreenshot chat={current} />
              </div>
            </div>
            <p aria-live="polite" className="h-display rounded-lg border-2 border-accent bg-surface px-3 py-1 text-lg text-accent">{current.verdict}</p>
            <div className="flex items-center gap-2 text-sm">
              <button type="button" onClick={() => show(open! - 1)} aria-label="Previous chat" className="btn-ghost min-h-11 rounded-full px-4">←</button>
              <button type="button" onClick={() => dialog.current!.close()} className="btn-ghost min-h-11 rounded-full px-5">Close</button>
              <button type="button" onClick={() => show(open! + 1)} aria-label="Next chat" className="btn-ghost min-h-11 rounded-full px-4">→</button>
            </div>
          </div>
        )}
      </dialog>

      <p data-reveal className="h-display mt-10 text-center text-2xl sm:text-3xl">There&apos;s a better way to do this ↓</p>
    </section>
  );
}
