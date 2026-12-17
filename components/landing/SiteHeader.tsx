"use client";

import Link from "next/link";
import { useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/format";
import { BRANDS_PATH, CREATORS_PATH, Logo, WRAP } from "./parts";
import { SideSwitch } from "./SideSwitch";

const TONES = {
  brand: {
    outline: "border-ink/25 hover:bg-line",
    menu: "bg-surface",
    rule: "divide-line",
  },
  creator: {
    outline: "border-white hover:bg-white/15",
    menu: "bg-pop-dark",
    rule: "divide-white/20",
  },
} as const;

/** Top bar of both public pages. The Brands / Creators switch tells visitors which side they are on. */
export function SiteHeader({ side, links }: { side: keyof typeof TONES; links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const tone = TONES[side];

  return (
    <header className={cn(WRAP, "py-4")}>
      <div className="flex items-center justify-between gap-2.5">
        <Logo href={side === "brand" ? BRANDS_PATH : CREATORS_PATH} white={side === "creator"} nameClass="max-lg:hidden" />

        <SideSwitch side={side} />

        <div className="flex items-center gap-5 text-[15px] font-medium max-lg:hidden">
          {links.slice(0, 2).map((link) => (
            <a key={link.href} href={link.href} className="inline-flex min-h-11 items-center underline-offset-[5px] hover:underline">{link.label}</a>
          ))}
          <ThemeToggle className="size-11" />
          <Link href={`/login/${side}`} className={cn("inline-flex min-h-11 items-center rounded-full border px-4 transition-colors", tone.outline)}>Log in</Link>
        </div>

        <button type="button" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)} className={cn("min-h-11 cursor-pointer rounded-full border px-4 text-[15px] font-medium transition-colors lg:hidden", tone.outline)}>
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <nav id="site-menu" aria-label="Menu" className={cn("mt-3 flex flex-col divide-y rounded-[20px] px-5 py-2 font-medium lg:hidden", tone.menu, tone.rule)}>
          {links.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)} className="py-3.5">{link.label}</a>
          ))}
          <Link href={`/login/${side}`} className="py-3.5">Log in</Link>
        </nav>
      )}
    </header>
  );
}
