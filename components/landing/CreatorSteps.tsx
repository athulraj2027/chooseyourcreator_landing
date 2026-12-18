"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Banknote, Building2, Check, FileSignature, Landmark, Lock, MessageSquare, Send, Upload, UserRound } from "lucide-react";
import { cn } from "@/lib/format";
import { H2, WRAP } from "./parts";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Small labelled box used inside the diagrams. */
function Node({ icon, label, sub, tone = "plain" }: { icon: ReactNode; label: string; sub?: string; tone?: "plain" | "pop" }) {
  return (
    <div className={cn("flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-2xl border px-3 py-4 text-center", tone === "pop" ? "border-pop bg-pop text-white" : "border-line bg-surface")}>
      <span className={cn("flex size-10 items-center justify-center rounded-lg", tone === "pop" ? "bg-white/20" : "bg-pop-soft text-pop-dark")}>{icon}</span>
      <p className="text-[15px] font-semibold leading-tight">{label}</p>
      {sub && <p className={cn("text-sm leading-snug", tone === "pop" ? "text-white/85" : "text-muted")}>{sub}</p>}
    </div>
  );
}

/** Arrow between two nodes: points down on phones, right on wider screens. */
function Link({ label }: { label?: string }) {
  return (
    <div aria-hidden="true" className="flex shrink-0 flex-col items-center justify-center gap-0.5 text-pop sm:flex-row">
      <ArrowRight className="size-5 rotate-90 sm:rotate-0" />
      {label && <span className="text-xs font-semibold text-muted">{label}</span>}
    </div>
  );
}

function Flow({ children }: { children: ReactNode }) {
  return <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">{children}</div>;
}

function Caption({ children }: { children: ReactNode }) {
  return <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted">{children}</p>;
}

function ApplyDiagram() {
  return (
    <div>
      <Caption>What you send</Caption>
      <div className="rounded-2xl border border-line bg-surface p-4">
        <p className="font-semibold">Summer skincare launch</p>
        <p className="text-sm text-muted">Instagram, 1 reel and 2 stories</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-line px-3 py-2.5">
            <p className="text-xs text-muted">Your rate</p>
            <p className="font-semibold tabular-nums">₹6,000</p>
          </div>
          <div className="rounded-lg border border-line px-3 py-2.5">
            <p className="text-xs text-muted">Your pitch</p>
            <p className="text-sm">I make skincare reels for 24k followers…</p>
          </div>
        </div>
        <p className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-pop px-4 text-sm font-medium text-white sm:w-auto"><Send className="size-4" />Send pitch</p>
      </div>
      <Flow>
        <Node icon={<UserRound className="size-5" />} label="You apply" />
        <Link />
        <Node icon={<Building2 className="size-5" />} label="Brand reads it" sub="Shortlist or approve" />
      </Flow>
    </div>
  );
}

function SignDiagram() {
  return (
    <div>
      <Caption>One agreement, two signatures</Caption>
      <div className="rounded-2xl border border-line bg-surface p-4">
        <p className="font-semibold">Agreement</p>
        <ul className="mt-2 divide-y divide-line text-sm">
          {[["Deadline", "18 January"], ["Revision rounds", "2"], ["Usage rights", "Organic posts only"]].map(([k, v]) => (
            <li key={k} className="flex justify-between gap-4 py-2"><span className="text-muted">{k}</span><span className="font-semibold">{v}</span></li>
          ))}
        </ul>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg border border-dashed border-pop px-3 py-3"><Check className="mb-1 size-4 text-pop" />You sign<span className="block text-xs text-muted">with DigiLocker</span></div>
          <div className="rounded-lg border border-dashed border-pop px-3 py-3"><Check className="mb-1 size-4 text-pop" />Brand signs<span className="block text-xs text-muted">with DigiLocker</span></div>
        </div>
      </div>
      <Flow>
        <Node icon={<MessageSquare className="size-5" />} label="Suggest edits" />
        <Link />
        <Node icon={<FileSignature className="size-5" />} label="Both sign" sub="Agreement is ready" />
      </Flow>
    </div>
  );
}

function PayInDiagram() {
  return (
    <div>
      <Caption>Where the money is</Caption>
      <Flow>
        <Node icon={<Building2 className="size-5" />} label="Brand" sub="Pays ₹6,000" />
        <Link label="pays in" />
        <Node icon={<Lock className="size-5" />} label="Held safely" sub="Not released yet" tone="pop" />
        <Link label="after approval" />
        <Node icon={<UserRound className="size-5" />} label="You" sub="Waiting" />
      </Flow>
      <p className="mt-4 rounded-2xl bg-pop-soft px-4 py-3 text-sm text-pop-dark">Do not start filming until the agreement shows <strong>Active</strong>. That means the money is there.</p>
    </div>
  );
}

function DeliverDiagram() {
  const rounds = [
    ["Draft 1", "You upload the reel", <Upload key="u" className="size-4" />],
    ["Feedback", "Brand asks for a change", <MessageSquare key="m" className="size-4" />],
    ["Draft 2", "You send the fixed version", <Upload key="u2" className="size-4" />],
    ["Approved", "The piece is done", <Check key="c" className="size-4" />],
  ] as const;
  return (
    <div>
      <Caption>One thread per piece</Caption>
      <ol className="relative grid gap-3">
        {rounds.map(([title, text, icon], i) => (
          <li key={title} className="flex items-start gap-3">
            <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", i === rounds.length - 1 ? "bg-pop text-white" : "bg-pop-soft text-pop-dark")}>{icon}</span>
            <div className="min-w-0 border-b border-line pb-3 grow">
              <p className="font-semibold leading-tight">{title}</p>
              <p className="text-sm text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted">The agreement says how many rounds of changes are included. The default is two.</p>
    </div>
  );
}

function PaidDiagram() {
  return (
    <div>
      <Caption>How your payout reaches you</Caption>
      <Flow>
        <Node icon={<Lock className="size-5" />} label="Held fee" sub="₹6,000" />
        <Link label="all approved" />
        <Node icon={<Banknote className="size-5" />} label="Commission" sub="Taken from payout" />
        <Link />
        <Node icon={<Landmark className="size-5" />} label="Your bank" sub="Verified account" tone="pop" />
      </Flow>
      <p className="mt-4 rounded-2xl bg-pop-soft px-4 py-3 text-sm text-pop-dark">If you and the brand cannot agree, open a dispute. The money stays frozen while our team reviews it.</p>
    </div>
  );
}

const STEPS = [
  {
    name: "Apply",
    lead: "Find a campaign you like and tell the brand why you fit.",
    points: ["Filter campaigns by platform and see the fee range before you apply", "Set your own rate in your pitch, or accept an invitation a brand sends you", "Some campaigns set a minimum following. You see it first"],
    money: "Nothing to pay. Applying is free.",
    diagram: <ApplyDiagram />,
  },
  {
    name: "Sign",
    lead: "Read the agreement before you say yes. Every term is written down.",
    points: ["See the deliverables, deadline, revision rounds and usage rights", "Suggest edits to the brand until you both agree", "Both of you sign with DigiLocker. Nothing starts before that"],
    money: "No money has moved yet.",
    diagram: <SignDiagram />,
  },
  {
    name: "Brand pays in",
    lead: "The brand pays the fee first. It is held while you work, so you start knowing it is there.",
    points: ["The agreement turns Active once the payment is in", "The brand cannot take the money back while you deliver", "You are notified, then you can film"],
    money: "Fee held. Not yet released to you.",
    diagram: <PayInDiagram />,
    paid: true,
  },
  {
    name: "Deliver",
    lead: "Upload each piece for approval. Changes stay in one thread, so nothing gets lost.",
    points: ["Upload a draft for every reel, story or video in the agreement", "The brand approves it, or asks for changes within the included rounds", "If a brand goes quiet, the piece is approved after the days set in the agreement"],
    money: "Fee still held until every piece is approved.",
    diagram: <DeliverDiagram />,
  },
  {
    name: "Get paid",
    lead: "When every piece is approved, your payout is sent to your verified bank account.",
    points: ["The platform commission is taken from your payout. It is shown before you apply", "Payout goes to the bank account you verified in your profile", "Brands you finish with can leave you a review"],
    money: "Released to your bank account.",
    diagram: <PaidDiagram />,
    paid: true,
  },
];

/**
 * The creator journey. The section stays in place while the visitor scrolls and the step changes by itself
 * with a short fade. With reduced motion nothing is pinned and the steps are picked by tapping.
 */
export function CreatorSteps() {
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
          start: () => ((pin.current?.offsetHeight ?? 0) < window.innerHeight - 24 ? "center center" : "top top+=12"),
          end: () => `+=${Math.round(window.innerHeight * 1.65 * STEPS.length)}`,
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

  useGSAP(
    () => {
      if (!trigger.current) return;
      gsap.fromTo("[data-swap]", { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power3.out", overwrite: true });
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
    if (st) window.scrollTo({ top: st.start + ((i + 0.5) / STEPS.length) * (st.end - st.start) });
    else setIndex(i);
  };

  return (
    <section ref={root} id="steps" data-open className="bg-band pt-16 text-white sm:pt-24 lg:pt-28">
      <div ref={pin}>
        <div className={WRAP}>
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
            <h2 className={cn(H2, "max-w-[18ch]")}>From your application to your bank account</h2>
            <p className="max-w-[22rem] text-white/70">Keep scrolling to follow one deal, and see where the money is at each step.</p>
          </div>

          <div ref={tabs} role="group" aria-label="Steps" className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:mt-10 sm:px-8 lg:mx-0 lg:px-0">
            {STEPS.map((s, i) => (
              <button
                key={s.name}
                type="button"
                aria-pressed={i === index}
                onClick={() => pick(i)}
                className={cn(
                  "min-h-12 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-5 font-display text-[17px] font-semibold tracking-[-0.02em] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white",
                  i === index ? "bg-white text-black" : "bg-white/8 text-white/85 hover:bg-white/15",
                )}
              >
                {i + 1}. {s.name}
              </button>
            ))}
          </div>
        </div>

        {/* Full width, square edges: the step changes inside this band. */}
        <div aria-live="polite" className={cn("mt-5 w-full transition-colors duration-500 sm:mt-8", "paid" in step && step.paid ? "bg-pop" : "bg-white/8")}>
          <div data-swap className={cn(WRAP, "grid gap-6 py-6 sm:py-10 lg:grid-cols-[1fr_1.15fr] lg:gap-12 lg:py-12")}>
            <div className="min-w-0">
              <p className="text-sm font-semibold uppercase tracking-wider text-white/75">Step {index + 1} of {STEPS.length}</p>
              <h3 className="mt-3 font-display text-[1.9rem] font-semibold leading-tight tracking-[-0.03em] sm:text-4xl">{step.name}</h3>
              <p className="mt-3 text-lg leading-normal">{step.lead}</p>
              <ul className="mt-5 grid gap-3">
                {step.points.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-base leading-normal text-white/90">
                    <Check className="mt-1 size-4 shrink-0" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-black/25 px-4 py-2 text-sm font-medium"><Banknote className="size-4 shrink-0" />{step.money}</p>
            </div>
            <div className="light-scope min-w-0 self-center bg-surface p-4 text-ink sm:p-6">{step.diagram}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
