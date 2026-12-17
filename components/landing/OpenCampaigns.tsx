"use client";

import { useState } from "react";
import { cn } from "@/lib/format";

// Sample campaigns: the panel shows what a creator sees, and nothing here is sent anywhere.
const CAMPAIGNS = [
  { title: "Summer skincare launch", platform: "Instagram", make: "1 reel, 2 stories", fee: "₹4,000 to ₹6,000" },
  { title: "Budget phone review", platform: "YouTube", make: "1 video", fee: "₹8,000 to ₹12,000" },
  { title: "Café opening weekend", platform: "Instagram", make: "1 reel", fee: "₹4,000" },
  { title: "Festive home makeover", platform: "Facebook", make: "2 videos", fee: "₹7,500 to ₹10,000" },
];
const PLATFORMS = ["All", "Instagram", "YouTube", "Facebook"];

export function OpenCampaigns() {
  const [platform, setPlatform] = useState("All");
  const [applied, setApplied] = useState<string[]>([]);
  const toggle = (title: string) => setApplied((list) => (list.includes(title) ? list.filter((t) => t !== title) : [...list, title]));

  return (
    <div className="overflow-hidden rounded-3xl bg-surface text-ink shadow-[0_30px_60px_-36px_rgb(0_0_0/0.6)]">
      <div className="flex flex-wrap items-center justify-between gap-3.5 border-b border-line px-4 py-4 lg:px-6">
        <div>
          <p className="font-display text-[21px] font-semibold leading-tight tracking-[-0.02em]">Open campaigns</p>
          <p className="text-sm text-muted">Examples of what brands post</p>
        </div>
        <div role="group" aria-label="Filter by platform" className="flex flex-wrap gap-1.5">
          {PLATFORMS.map((p) => (
            <button key={p} type="button" aria-pressed={p === platform} onClick={() => setPlatform(p)} className={cn("min-h-11 cursor-pointer rounded-full px-3 text-sm font-medium transition-colors sm:px-3.5", p === platform ? "bg-pop text-white" : "bg-brand-soft hover:bg-line")}>
              {p}
            </button>
          ))}
        </div>
      </div>
      {/* Keeps its height while filtering on wide screens, so the page does not jump. */}
      <ul className="divide-y divide-line sm:min-h-[21rem]">
        {CAMPAIGNS.filter((c) => platform === "All" || c.platform === platform).map((c) => {
          const on = applied.includes(c.title);
          return (
            <li key={c.title} className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-4 py-3.5 sm:min-h-[5.25rem] lg:px-6">
              <div className="min-w-0 flex-[1_1_220px]">
                <p className="font-semibold leading-snug">{c.title}</p>
                <p className="text-sm text-muted">{c.platform}, {c.make}</p>
              </div>
              <p className="flex-[1_0_120px] font-semibold tabular-nums">{c.fee}</p>
              <button type="button" aria-pressed={on} aria-label={`${on ? "Withdraw from" : "Apply to"} ${c.title}`} onClick={() => toggle(c.title)} className={cn("min-h-11 min-w-[98px] cursor-pointer rounded-full px-3.5 text-sm font-medium transition-colors", on ? "bg-pop-soft text-pop-dark dark:text-chart-1" : "bg-ink text-on-ink hover:bg-pop hover:text-white")}>
                {on ? "Applied" : "Apply"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
