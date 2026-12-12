"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useRef, useState } from "react";
import { Scene3D } from "./Scene3D";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Steps share one accent; ink and grey do the rest.
const ACCENT = "var(--color-brand)";
const STEPS = [
  { title: "Create or discover", scene: "discover" as const, text: "Brands post a campaign with deliverables and budget. Creators browse what's open." },
  { title: "Apply or invite", scene: "apply" as const, text: "Creators apply with their rate and pitch. Brands can also invite specific creators." },
  { title: "Choose", scene: "choose" as const, text: "Compare applicants by followers, engagement and rate, then shortlist and approve." },
  { title: "Agree", scene: "agree" as const, text: "Deliverables, fee, deadline, revisions and usage rights go into one agreement both sides sign." },
  { title: "Deliver", scene: "deliver" as const, text: "Submit drafts, request changes and approve, round by round, with comments attached." },
  { title: "Review", scene: "review" as const, text: "Both sides rate each other, so the next deal starts with a track record." },
];

export function HowItWorks({ images }: { images: (string | null)[] }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const items = gsap.utils.toArray<HTMLElement>("[data-step]");
      // The step crossing the middle of the screen is the highlighted one.
      items.forEach((item, i) => {
        ScrollTrigger.create({
          trigger: item,
          start: "top 58%",
          end: "bottom 58%",
          onToggle: (self) => self.isActive && setActive(i),
        });
      });
      gsap.fromTo(
        "[data-fill]",
        // Reveal by clipping, so each colour stays level with its own step.
        { clipPath: "inset(0% 0% 100% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: "[data-track]", start: "top 58%", end: "bottom 58%", scrub: 0.4 } },
      );
    },
    { scope: root },
  );

  return (
    <section ref={root} id="how" className="shell scroll-mt-16">
      <div className="grid gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="mb-2 font-hand text-2xl font-bold text-accent">How it works</p>
          <h2 className="h2">One deal, <span className="mark">start to finish</span></h2>
          <p className="mt-4 max-w-sm text-muted">Six steps, one place. Scroll to follow a collaboration from brief to review.</p>
          <div className="mt-10 hidden lg:block" aria-hidden="true">
            <p className="h-display text-8xl tabular-nums transition-colors duration-500" style={{ color: ACCENT }}>
              0{active + 1}
              <span className="text-3xl text-muted"> / 06</span>
            </p>
            <p key={active} className="pop h-display mt-2 text-2xl">{STEPS[active].title}</p>
            <div className="mt-5 flex gap-1.5">
              {STEPS.map((step, i) => (
                <span
                  key={step.title}
                  className={`h-2 rounded-full transition-all duration-500 ${i === active ? "w-10" : "w-4"}`}
                  style={{ background: i <= active ? ACCENT : "var(--color-line)" }}
                />
              ))}
            </div>
          </div>
        </div>

        <div data-track className="relative">
          <span aria-hidden="true" className="absolute bottom-0 left-[19px] top-0 w-0.5 bg-line" />
          <span data-fill aria-hidden="true" className="absolute bottom-0 left-[18px] top-0 w-1 rounded-full bg-brand" />
          <ol className="space-y-8 lg:space-y-14">
            {STEPS.map(({ title, text, scene }, i) => {
              const on = i === active;
              const done = i < active;
              return (
                <li
                  key={title}
                  data-step
                  data-on={on || done}
                  aria-current={on ? "step" : undefined}
                  className="group relative pl-14 sm:pl-16"
                  style={{ "--accent": ACCENT } as React.CSSProperties}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-6 grid size-10 place-items-center rounded-full border-2 border-(--accent) text-sm font-semibold transition-all duration-500 ${
                      on ? "pulse scale-110 bg-(--accent) text-on-ink" : done ? "bg-(--accent) text-on-ink" : "bg-surface text-(--accent)"
                    }`}
                  >
                    {done ? "✓" : i + 1}
                  </span>
                  <div
                    className={`max-w-md rounded-[2rem] border border-ink/15 bg-surface p-2.5 transition-all duration-500 ${
                      on
                        ? "shadow-[0_28px_55px_-24px_rgb(0_0_0/0.3),0_2px_12px_rgb(0_0_0/0.05)] motion-safe:scale-[1.02]"
                        : "shadow-[0_12px_30px_-20px_rgb(0_0_0/0.22)] motion-safe:scale-[0.97] motion-safe:opacity-65"
                    }`}
                  >
                    <div className={`relative h-36 overflow-hidden rounded-[1.5rem] sm:h-40 ${on ? "bg-wash" : "bg-surface"}`}>
                      {images[i] ? (
                        <Image src={images[i]} alt={`Illustration: ${title}`} fill sizes="(min-width: 640px) 448px, 100vw" className="object-cover" />
                      ) : (
                        <Scene3D kind={scene} />
                      )}
                    </div>
                    <div className="px-4 pb-4 pt-5 sm:px-6">
                      <p className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-500 ${on ? "bg-ink text-on-ink" : "bg-wash text-muted"}`}>
                        Step {i + 1}
                      </p>
                      <h3 className="h-display text-xl sm:text-2xl">{title}</h3>
                      <p className="mt-2 leading-7 text-muted">{text}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
