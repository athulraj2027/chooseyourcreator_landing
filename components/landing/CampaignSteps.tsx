"use client";

import { useState } from "react";
import { cn } from "@/lib/format";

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

/** Five steps of a campaign; each one also says where the brand's money is. */
export function CampaignSteps() {
  const [index, setIndex] = useState(0);
  const step = STEPS[index]!;

  return (
    <div className="mt-8 grid gap-5 sm:mt-14 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
      <div role="group" aria-label="Campaign steps" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-col lg:gap-1.5 lg:px-0">
        {STEPS.map((s, i) => (
          <button
            key={s.name}
            type="button"
            aria-pressed={i === index}
            onClick={(event) => {
              setIndex(i);
              event.currentTarget.scrollIntoView({ block: "nearest", inline: "center" });
            }}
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
        <div className="flex-1 p-6 sm:p-10">
          <p className="min-h-[5lh] max-w-[54ch] sm:min-h-[3lh]">{step.text}</p>
          <dl className="mt-5 border-t border-line">
            {step.rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-5 border-b border-line py-3.5">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className={cn("flex flex-wrap items-baseline justify-between gap-x-6 px-6 py-5 transition-colors sm:px-10", step.funded ? "bg-pop text-white" : "bg-canvas")}>
          <span className="text-[15px]">{step.note}</span>
          <span className="font-display text-2xl font-semibold tracking-[-0.03em] sm:text-[2.1rem]">{step.money}</span>
        </p>
      </div>
    </div>
  );
}
