"use client";

import { useState } from "react";
import { cn } from "@/lib/format";
import { FREE_CAMPAIGNS, PLAN_ROWS, type PlanColumn } from "@/lib/public-plans";
import { BAND, H2, WRAP } from "./parts";

const CELL = "border-b border-line px-4 py-4 text-left group-last:border-b-0 sm:px-5";
const STICKY = "sticky left-0 z-10 bg-surface max-sm:w-32 max-sm:pr-2";

export function Pricing({ plans }: { plans: PlanColumn[] }) {
  const [yearly, setYearly] = useState(false);
  const period = yearly ? "a year" : "a month";
  const tint = (plan: PlanColumn) => plan.code === "growth" && "bg-pop-soft";

  return (
    <section id="pricing" className="bg-backdrop">
      <div className={cn(WRAP, BAND)}>
        <div data-reveal className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
          <div>
            <h2 className={H2}>Plans and prices</h2>
            <p className="mt-4 max-w-[54ch] text-muted">You pay the creator the fee you agreed. Our commission comes out of their payout, so it never adds to your bill.</p>
          </div>
          <div role="group" aria-label="Billing period" className="flex gap-1 rounded-full bg-line p-1">
            {[false, true].map((value) => (
              <button key={String(value)} type="button" aria-pressed={yearly === value} onClick={() => setYearly(value)} className={cn("min-h-11 cursor-pointer rounded-full px-5 text-[15px] font-medium transition-colors", yearly === value ? "bg-ink text-on-ink" : "hover:bg-surface")}>
                {value ? "Yearly" : "Monthly"}
              </button>
            ))}
          </div>
        </div>

        <div data-reveal tabIndex={0} role="region" aria-label="Plan comparison" className="mt-8 overflow-x-auto rounded-3xl bg-surface sm:mt-12">
          <table className="w-full min-w-[760px] table-fixed border-separate border-spacing-0 sm:min-w-[900px]">
            <thead>
              <tr className="align-bottom">
                <th scope="col" className={cn(STICKY, "w-[22%] border-b border-ink px-4 py-6 text-left text-[15px] font-medium text-muted sm:px-5")}>What you get</th>
                {plans.map((plan) => (
                  <th key={plan.code} scope="col" className={cn("border-b border-ink px-4 py-6 text-left font-normal sm:px-5", tint(plan))}>
                    <span className="block font-semibold">{plan.name}</span>
                    <span className="mt-1.5 block font-display text-[1.7rem] font-semibold leading-tight tracking-[-0.035em] sm:text-[2rem]">{yearly ? plan.yearly : plan.monthly}</span>
                    <span className="mt-1 block text-sm leading-snug text-muted">{plan.free ? `for your first ${FREE_CAMPAIGNS} campaigns` : plan.trialDays ? `${period}, ${plan.trialDays}-day trial` : period}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PLAN_ROWS.map((label, i) => (
                <tr key={label} className="group">
                  <th scope="row" className={cn(CELL, STICKY, "font-medium")}>{label}</th>
                  {plans.map((plan) => (
                    <td key={plan.code} className={cn(CELL, tint(plan))}>{plan.cells[i]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
