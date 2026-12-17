"use client";

import { useState } from "react";
import { bpsToPercent, cn, formatMoney } from "@/lib/format";
import { BAND, H2, WRAP } from "./parts";

/** Lets a creator see what reaches their bank for a given rate. `bps` is the platform's commission. */
export function PayoutCalculator({ bps }: { bps: number }) {
  const [rate, setRate] = useState(20_000);
  const commission = Math.round((rate * bps) / 10_000);

  return (
    <section id="payout" className={cn(WRAP, BAND, "grid items-center gap-10 lg:grid-cols-2 lg:gap-24")}>
      <div data-reveal className="min-w-0">
        <h2 className={H2}>Name your rate and see your payout</h2>
        <p className="mt-5 max-w-[46ch] text-muted">You set the rate when you apply. Our commission comes off when the campaign completes.</p>
        <label htmlFor="rate" className="mt-8 flex items-baseline justify-between gap-4 font-semibold">
          Your rate
          <output htmlFor="rate" className="text-[22px] tabular-nums">{formatMoney(rate)}</output>
        </label>
        <input id="rate" type="range" min={1000} max={50_000} step={500} value={rate} aria-valuetext={formatMoney(rate)} onChange={(e) => setRate(Number(e.target.value))} className="h-11 w-full cursor-pointer accent-pop" />
      </div>

      <div data-reveal className="min-w-0 rounded-[1.75rem] bg-pop-soft p-6 sm:p-12">
        <p>Paid to your bank</p>
        <p aria-live="polite" className="mt-1 font-display text-[3.6rem] font-semibold leading-none tracking-[-0.055em] text-pop-dark tabular-nums dark:text-chart-1 sm:text-[6rem] lg:text-[clamp(4.5rem,7.6vw,7rem)]">{formatMoney(rate - commission)}</p>
        <dl className="mt-9 border-t border-pop/25">
          <div className="flex justify-between gap-4 border-b border-pop/25 py-3.5">
            <dt>Agreed fee</dt>
            <dd className="font-semibold tabular-nums">{formatMoney(rate)}</dd>
          </div>
          <div className="flex justify-between gap-4 pt-3.5">
            <dt>Commission at {bpsToPercent(bps)}</dt>
            <dd className="font-semibold tabular-nums">− {formatMoney(commission)}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
