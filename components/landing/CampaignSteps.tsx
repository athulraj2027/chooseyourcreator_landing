"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/format";
import { BAND, H2, WRAP } from "./parts";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STEPS = [
  {
    name: "Write the brief",
    text: "Say what you are launching, which platforms you want and what each creator should make.",
    rows: [["Campaign", "Summer skincare launch"], ["Each creator makes", "1 reel, 2 stories"], ["Budget per creator", "₹4,000 to ₹6,000"], ["Creators needed", "5 on Instagram"]],
    money: "₹0",
    note: "Nothing to pay yet",
  },
  {
    name: "Choose creators",
    text: "Read each pitch, then shortlist, approve or decline. Approving a creator takes one place on the campaign.",
    rows: [["Applicant", "Asha, Beauty, Kochi"], ["Followers", "24,000"], ["Engagement", "6.1%"], ["Rate", "₹6,000"]],
    money: "₹0",
    note: "Nothing to pay yet",
  },
  {
    name: "Sign the agreement",
    text: "The terms are drafted when you confirm a creator. Edit them together, then both sign with DigiLocker.",
    rows: [["Deadline", "18 January"], ["Revision rounds", "2"], ["Usage rights", "Organic posts only"], ["Signed by", "Brand and creator"]],
    money: "₹6,000",
    note: "Due after both signatures",
  },
  {
    name: "Pay in",
    text: "You pay the agreed fee and it is held while the creator works. They start knowing the money is there.",
    rows: [["Agreed fee", "₹6,000"], ["Signed by", "Brand and creator"], ["Agreement", "Active"], ["Creator", "Can start work"]],
    money: "₹6,000",
    note: "Held until you approve",
    funded: true,
  },
  {
    name: "Approve the work",
    text: "Approve each piece, ask for changes or reject it. If something goes wrong, open a dispute and the payment stays frozen while we review it.",
    rows: [["Reel", "Approved after 1 revision"], ["Story 1", "Approved"], ["Story 2", "Approved"], ["Agreement", "Completed"]],
    money: "₹6,000",
    note: "Released to the creator",
    funded: true,
  },
];

/**
 * Five steps of a campaign; each one also says where the brand's money is. The band stays in place while
 * the visitor scrolls and the step changes by itself; once the last step has shown, the page moves on.
 * With reduced motion nothing is pinned and the steps are picked by tapping.
 */
export function CampaignSteps() {
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const shown = useRef(0);
  const step = STEPS[index]!;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        trigger.current = ScrollTrigger.create({
          trigger: pin.current,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          // Centered when it fits the screen, otherwise from the top so the card is never cut off.
          start: () => ((pin.current?.offsetHeight ?? 0) < window.innerHeight - 24 ? "center center" : "top top+=12"),
          end: () => `+=${Math.round(window.innerHeight * 0.55 * STEPS.length)}`,
          onUpdate: (self) => {
            const next = Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length));
            if (next !== shown.current) {
              shown.current = next;
              setIndex(next);
            }
          },
        });
        return () => { trigger.current = null; };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  // The content of the card changes with a short fade, and the list keeps the current step in view.
  useGSAP(
    () => {
      if (!trigger.current) return;
      gsap.fromTo("[data-swap]", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power3.out", overwrite: true });
    },
    { dependencies: [index], scope: root },
  );
  useEffect(() => {
    const list = tabs.current;
    const tab = list?.children[index] as HTMLElement | undefined;
    if (list && tab && list.scrollWidth > list.clientWidth) list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [index]);

  const pick = (i: number) => {
    const st = trigger.current;
    // While pinned, move the page to that step so the scroll and the card stay in step.
    if (st) window.scrollTo({ top: st.start + ((i + 0.5) / STEPS.length) * (st.end - st.start) });
    else setIndex(i);
  };

  return (
    <section ref={root} id="steps" data-open className="bg-band text-white">
      <div className={cn(WRAP, BAND)}>
        <div ref={pin}>
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
            <h2 className={cn(H2, "max-w-[44rem]")}>One campaign, from brief to payout</h2>
            <p className="max-w-[22rem] text-white/70">Keep scrolling to follow one campaign, and see where your money is at each step.</p>
          </div>
          <div className="mt-6 grid gap-4 sm:mt-14 sm:gap-5 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
            <div ref={tabs} role="group" aria-label="Campaign steps" className="no-scrollbar relative -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-col lg:gap-1.5 lg:px-0">
              {STEPS.map((s, i) => (
                <button
                  key={s.name}
                  type="button"
                  aria-pressed={i === index}
                  onClick={() => pick(i)}
                  className={cn(
                    "min-h-12 shrink-0 cursor-pointer whitespace-nowrap rounded-2xl px-4 text-left font-display text-[17px] font-semibold tracking-[-0.02em] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-pop lg:px-6 lg:py-5 lg:text-[1.55rem]",
                    i === index ? "bg-white text-black" : "bg-white/8 text-white/85 hover:bg-white/15",
                  )}
                >
                  {s.name}
                </button>
              ))}
            </div>

            <div aria-live="polite" className="light-scope flex min-w-0 flex-col overflow-hidden rounded-[1.75rem] bg-surface">
              <div data-swap className="flex-1 p-5 sm:p-10">
                <p className="min-h-[5lh] max-w-[54ch] sm:min-h-[3lh]">{step.text}</p>
                <dl className="mt-4 border-t border-line sm:mt-5">
                  {step.rows.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-5 border-b border-line py-3 sm:py-3.5">
                      <dt className="text-muted">{label}</dt>
                      <dd className="text-right font-semibold">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <p className={cn("flex flex-wrap items-baseline justify-between gap-x-6 px-5 py-4 transition-colors sm:px-10 sm:py-5", step.funded ? "bg-pop text-white" : "bg-canvas")}>
                <span className="text-[15px]">{step.note}</span>
                <span className="font-display text-2xl font-semibold tracking-[-0.03em] sm:text-[2.1rem]">{step.money}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
