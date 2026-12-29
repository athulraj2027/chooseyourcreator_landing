"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BRANDS_PATH, CREATORS_PATH, type LandingSide } from "./parts";

/** Section ids and names, in page order. */
const LINKS: Record<LandingSide, { id: string; label: string }[]> = {
  brand: [
    { id: "how", label: "How it works" },
    { id: "features", label: "Features" },
    { id: "pricing", label: "Pricing" },
    { id: "faq", label: "FAQ" },
  ],
  creator: [
    { id: "how", label: "How it works" },
    { id: "features", label: "Features" },
    { id: "payout", label: "Your payout" },
    { id: "faq", label: "FAQ" },
  ],
};

/**
 * Floating navigation styled after the iPhone's Dynamic Island.
 * Full length at the top of the page; once you scroll it shrinks and names the
 * current section, and stretches out again on hover or keyboard focus.
 */
export function Island({ side }: { side: LandingSide }) {
  const links = LINKS[side];
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState("");

  useEffect(() => {
    const onScroll = () => {
      setCompact(window.scrollY > 80);
      const current = links.filter((link) => {
        const el = document.getElementById(link.id);
        return el && el.getBoundingClientRect().top < window.innerHeight * 0.4;
      }).at(-1);
      setSection(current?.label ?? "");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [links]);

  const small = compact && !open;

  return (
    <header className="light-scope pointer-events-none fixed inset-x-0 top-1.5 z-20 flex justify-center px-3">
      <div
        onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(true)}
        onPointerLeave={() => setOpen(false)}
        onFocus={(event) => event.target.matches(":focus-visible") && setOpen(true)}
        onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
        className={`island pointer-events-auto flex h-14 w-full items-center justify-between gap-3 rounded-full bg-ink p-2 text-white dark:bg-[#1c1c22] dark:ring-1 dark:ring-white/15 shadow-[0_18px_40px_-16px_rgb(0_0_0/0.55)] transition-[max-width] duration-700 ease-[cubic-bezier(0.34,1.45,0.64,1)] motion-reduce:transition-none ${
          small ? "max-w-[430px]" : "max-w-[860px]"
        }`}
      >
        <a href="#top" className="flex shrink-0 items-center gap-2.5 font-display font-semibold tracking-tight">
          {/* The logo is black line art, so it sits on a white disc. */}
          <span className="ml-1 grid size-8 place-items-center rounded-full bg-white">
            <Image src="/logo.png" alt="" width={25} height={24} priority />
          </span>
          <span className={small ? "sr-only max-sm:not-sr-only" : "max-[359px]:sr-only"}>ChooseYourCreator</span>
        </a>

        <div className="relative flex min-w-0 flex-1 items-center justify-center self-stretch">
          <nav
            className={`hidden gap-7 whitespace-nowrap text-sm text-white/70 transition-opacity duration-300 md:flex ${
              small ? "pointer-events-none absolute opacity-0" : "opacity-100 delay-150"
            }`}
          >
            {links.map((link) => (
              <a key={link.id} href={`#${link.id}`} className="nav-link hover:text-white">
                {link.label}
              </a>
            ))}
            <Link href={side === "brand" ? CREATORS_PATH : BRANDS_PATH} className="nav-link hover:text-white max-lg:hidden">
              {side === "brand" ? "For creators" : "For brands"}
            </Link>
          </nav>
          {small && (
            <span key={section} aria-hidden="true" className="pop flex items-center gap-2 truncate text-sm font-medium max-sm:hidden">
              <span className="size-1.5 shrink-0 rounded-full bg-accent" />
              {section || "Welcome"}
            </span>
          )}
        </div>

        <ThemeToggle className="ml-auto" />
        <Link href={`/signup/${side}`} className="btn-ghost shrink-0 rounded-full py-2.5 max-sm:hidden">Get started</Link>
      </div>
    </header>
  );
}
