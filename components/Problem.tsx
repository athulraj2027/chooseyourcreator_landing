"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, useState } from "react";
import { ChatScreenshot, type Chat } from "./ChatScreenshot";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface Shot extends Chat {
  verdict: string;
  /** Where it lands: a pile on small screens, scattered on large ones. */
  place: string;
  tilt: number;
}

// Invented examples. The person holding the phone is "me".
const SHOTS: Shot[] = [
  {
    name: "Some Brand",
    time: "11:42",
    status: "Seen",
    verdict: "“Exposure” isn't rent.",
    place: "left-0 top-0 lg:left-0 lg:top-10",
    app: "instagram",
    tilt: -9,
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
    time: "09:15",
    status: "Seen 23 days ago",
    verdict: "Posted. Never paid.",
    place: "right-0 top-8 lg:right-auto lg:left-[19%] lg:top-52",
    app: "whatsapp",
    tilt: 6,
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
    name: "Some Creator",
    time: "20:07",
    status: "Delivered",
    verdict: "Paid. No post.",
    place: "left-[25%] top-[180px] md:top-[230px] lg:left-[38.5%] lg:top-0",
    app: "instagram",
    tilt: -4,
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
    name: "Some Brand",
    time: "23:58",
    status: "Typing…",
    verdict: "The 9th “small change”.",
    place: "left-0 top-[370px] md:top-[470px] lg:left-[57%] lg:top-56",
    app: "whatsapp",
    tilt: -7,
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
    name: "Some Creator",
    time: "14:30",
    status: "Seen",
    verdict: "Nothing in writing.",
    place: "right-0 top-[400px] md:top-[500px] lg:right-0 lg:top-12",
    app: "instagram",
    tilt: 9,
    lines: [
      ["me", "The reel doesn't show our product"],
      ["them", "You never said that"],
      ["me", "I did, on the call"],
      ["them", "Which call?"],
      ["me", "Can you edit it?"],
      ["them", "Editing is extra charge"],
    ],
  },
];

export function Problem() {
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
    const next = (i + SHOTS.length) % SHOTS.length;
    // As large as the window allows, leaving room for the controls.
    setZoom(Math.min(1.5, (window.innerHeight - 170) / 540, (window.innerWidth - 32) / 260));
    setOpen(next);
    if (!dialog.current!.open) dialog.current!.showModal();
  };

  useGSAP(
    () => {
      if (open === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-big]", { autoAlpha: 0, scale: 0.6, rotate: SHOTS[open].tilt, duration: 0.5, ease: "back.out(1.6)" });
    },
    { scope: root, dependencies: [open], revertOnUpdate: true },
  );

  const current = open === null ? null : SHOTS[open];

  return (
    <section ref={root} id="problem" className="mx-auto max-w-[1100px] overflow-x-clip px-5 py-24">
      <div data-reveal className="text-center">
        <p className="mb-2 font-hand text-2xl font-bold text-accent">Sound familiar?</p>
        <h2 className="h-display text-4xl leading-[1.05] sm:text-6xl">We&apos;ve all had this chat</h2>
        <p className="mt-4 text-sm text-muted">Tap a screenshot to open it.</p>
      </div>

      <ul data-pile className="relative mx-auto mt-10 h-[720px] max-w-[360px] [--z:0.6] md:h-[940px] md:max-w-[500px] md:[--z:0.82] lg:mx-10 lg:h-[760px] lg:max-w-none lg:[--z:0.9]">
        {SHOTS.map((shot, i) => (
          <li
            key={shot.verdict}
            className={`shot-slot absolute w-[calc(250px*var(--z))] ${shot.place}`}
            style={{ "--tilt": `${shot.tilt}deg` } as React.CSSProperties}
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
              <button type="button" onClick={() => show(open! - 1)} aria-label="Previous chat" className="btn-ghost rounded-full px-4">←</button>
              <button type="button" onClick={() => dialog.current!.close()} className="btn-ghost rounded-full px-5">Close</button>
              <button type="button" onClick={() => show(open! + 1)} aria-label="Next chat" className="btn-ghost rounded-full px-4">→</button>
            </div>
          </div>
        )}
      </dialog>

      <p data-reveal className="h-display mt-10 text-center text-2xl sm:text-3xl">There&apos;s a better way to do this ↓</p>
    </section>
  );
}
