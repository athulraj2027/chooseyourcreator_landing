"use client";

import { useState } from "react";
import { bpsToPercent, formatMoney } from "@/lib/format";
import { Eyebrow } from "./parts";

/** Lets a creator see what reaches their bank for a given rate. `bps` is the platform's commission. */
export function PayoutCalculator({ bps }: { bps: number }) {
  const [rate, setRate] = useState(20_000);
  const commission = Math.round((rate * bps) / 10_000);

  return (
    <section id="payout" className="shell grid scroll-mt-16 items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16">
      <div data-reveal className="min-w-0">
        <Eyebrow>Your payout</Eyebrow>
        <h2 className="h2">Name your rate, <span className="mark">see your payout</span></h2>
        <p className="mt-5 max-w-[46ch] text-muted">You set the rate when you apply. Our commission comes off when the campaign completes.</p>
        <label htmlFor="rate" className="mt-8 flex items-baseline justify-between gap-4 font-semibold">
          Your rate
          <output htmlFor="rate" className="text-[22px] tabular-nums">{formatMoney(rate)}</output>
        </label>
        <input id="rate" type="range" min={1000} max={50_000} step={500} value={rate} aria-valuetext={formatMoney(rate)} onChange={(e) => setRate(Number(e.target.value))} className="h-11 w-full cursor-pointer accent-pop" />
      </div>

      <div data-reveal className="min-w-0 light-scope rounded-[2.5rem] bg-linear-to-br from-pop to-pop-dark px-6 py-10 text-white shadow-[0_18px_30px_-18px_var(--color-pop)] sm:px-10">
        <p className="text-sm text-white/75">Paid to your bank</p>
        <p aria-live="polite" className="h-display mt-1 text-6xl tabular-nums sm:text-7xl">{formatMoney(rate - commission)}</p>
        <dl className="mt-9 border-t border-white/25">
          <div className="flex justify-between gap-4 border-b border-white/25 py-3.5">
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
