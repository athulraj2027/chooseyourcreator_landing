"use client";

import { useState } from "react";
import { cn, formatMoney } from "@/lib/format";

// Sample applicants: the panel shows what a brand sees, and nothing here is sent anywhere.
const PEOPLE = [
  { name: "Devika", about: "Beauty, Pune", followers: 112_000, engagement: 2.6, rate: 22_000, tint: "text-accent", hair: "M8 22C9 10 17 5 25 6c9 1 15 7 16 17M8 22c-2 6-2 10-1 14M41 23c2 5 2 9 1 13" },
  { name: "Rahul", about: "Grooming, Delhi", followers: 58_000, engagement: 3.4, rate: 14_000, tint: "text-ink", hair: "M10 16l4-7 3 5 4-8 4 7 5-6 2 7 6-2" },
  { name: "Asha", about: "Beauty, Kochi", followers: 24_000, engagement: 6.1, rate: 6_000, tint: "text-pop", hair: "M9 18C12 9 22 5 30 8c5 2 9 6 10 11M30 8c1-5 7-6 8-2 1 3-2 5-5 4" },
  { name: "Meera", about: "Lifestyle, Jaipur", followers: 9_000, engagement: 8.2, rate: 3_500, tint: "text-ink", hair: "M9 19c2-3 1-6 5-6 0-4 5-3 6-6 4 2 6-1 9 2 4-1 4 4 8 4 0 3 3 4 4 7" },
];
type Person = (typeof PEOPLE)[number];

const SORTS = [
  { label: "Most followers", compare: (a: Person, b: Person) => b.followers - a.followers },
  { label: "Best engagement", compare: (a: Person, b: Person) => b.engagement - a.engagement },
  { label: "Lowest rate", compare: (a: Person, b: Person) => a.rate - b.rate },
];

/** One place is already taken when the panel opens. */
const FILLED = 1;

function Face({ hair, tint }: { hair: string; tint: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-9 shrink-0 max-[359px]:hidden sm:size-11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M24 7c9-1 17 6 17 16 1 11-7 18-17 18C13 41 6 33 7 23 7 14 14 8 24 7z" />
      <path d={hair} className={tint} strokeWidth="3.4" />
      <path d="M17 23v.6M31 22v.6" strokeWidth="4" />
      <path d="M17 30c4 4 10 4 14-1" />
    </svg>
  );
}

const HEAD = "border-y border-line bg-wash px-2 py-2.5 text-right text-[13px] font-medium text-muted";
const CELL = "border-b border-line px-2 py-2 text-right tabular-nums group-last:border-b-0";

export function Applicants() {
  const [sort, setSort] = useState(SORTS[0]!);
  const [approved, setApproved] = useState(["Asha", "Meera"]);
  const toggle = (name: string) => setApproved((list) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]));

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_30px_60px_-40px_rgb(0_0_0/0.35)]">
      <div className="flex flex-wrap items-center justify-between gap-3.5 px-4 py-4 lg:px-6">
        <div>
          <p className="font-display text-[21px] font-semibold leading-tight tracking-[-0.02em]">Summer skincare launch</p>
          <p className="text-sm text-muted">Example campaign, {FILLED + approved.length} of 5 creators chosen</p>
        </div>
        <div role="group" aria-label="Sort applicants" className="flex flex-wrap gap-1.5">
          {SORTS.map((s) => (
            <button key={s.label} type="button" aria-pressed={s === sort} onClick={() => setSort(s)} className={cn("min-h-11 cursor-pointer rounded-full px-3.5 text-sm font-medium transition-colors", s === sort ? "bg-ink text-on-ink" : "bg-brand-soft hover:bg-line")}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <table className="w-full border-separate border-spacing-0 text-[15px]">
        <thead>
          <tr>
            <th scope="col" className={cn(HEAD, "w-2/5 pl-4 !text-left lg:pl-6")}>Applicant</th>
            <th scope="col" className={cn(HEAD, "max-sm:hidden")}>Followers</th>
            <th scope="col" className={cn(HEAD, "max-sm:hidden")}>Engagement</th>
            <th scope="col" className={HEAD}>Rate</th>
            <th scope="col" className={cn(HEAD, "pr-4 lg:pr-6")}>Decision</th>
          </tr>
        </thead>
        <tbody>
          {PEOPLE.toSorted(sort.compare).map((p) => {
            const on = approved.includes(p.name);
            return (
              <tr key={p.name} className="group">
                <th scope="row" className={cn(CELL, "pl-4 !text-left font-normal lg:pl-6")}>
                  <span className="flex items-center gap-2.5">
                    <Face hair={p.hair} tint={p.tint} />
                    <span className="min-w-0">
                      <span className="block font-semibold leading-tight">{p.name}</span>
                      <span className="block text-[13px] leading-snug text-muted">{p.about}</span>
                    </span>
                  </span>
                </th>
                <td className={cn(CELL, "max-sm:hidden")}>{p.followers.toLocaleString("en-IN")}</td>
                <td className={cn(CELL, "max-sm:hidden")}>{p.engagement}%</td>
                <td className={cn(CELL, "font-semibold")}>{formatMoney(p.rate)}</td>
                <td className={cn(CELL, "pr-4 lg:pr-6")}>
                  <button type="button" aria-pressed={on} aria-label={`${on ? "Undo approval of" : "Approve"} ${p.name}`} onClick={() => toggle(p.name)} className={cn("min-h-11 min-w-[86px] cursor-pointer rounded-full border px-2 text-sm font-medium transition-colors sm:min-w-[98px]", on ? "border-pop bg-pop text-white" : "border-ink/25 hover:bg-brand-soft")}>
                    {on ? "Approved" : "Approve"}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
