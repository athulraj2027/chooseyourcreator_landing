"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  { id: "how", label: "How it works" },
  { id: "features", label: "Features" },
  { id: "who", label: "Who it's for" },
  { id: "faq", label: "FAQ" },
];

/**
 * Floating navigation styled after the iPhone's Dynamic Island.
 * Full length at the top of the page; once you scroll it shrinks and names the
 * current section, and stretches out again on hover or keyboard focus.
 */
export function Island() {
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState("");

  useEffect(() => {
    const onScroll = () => {
      setCompact(window.scrollY > 80);
      const current = LINKS.filter((link) => {
        const el = document.getElementById(link.id);
        return el && el.getBoundingClientRect().top < window.innerHeight * 0.4;
      }).at(-1);
      setSection(current?.label ?? "");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const small = compact && !open;

  return (
    <header className="light-scope pointer-events-none fixed inset-x-0 top-1.5 z-20 flex flex-col items-center gap-2 px-3">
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
          <span className={small ? "sr-only" : "max-[359px]:sr-only"}>ChooseYourCreator</span>
        </a>

        <div className="relative flex min-w-0 flex-1 items-center justify-center self-stretch">
          <nav
            className={`hidden gap-7 whitespace-nowrap text-sm text-white/70 transition-opacity duration-300 md:flex ${
              small ? "pointer-events-none absolute opacity-0" : "opacity-100 delay-150"
            }`}
          >
            {LINKS.map((link) => (
              <a key={link.id} href={`#${link.id}`} className="nav-link hover:text-white">
                {link.label}
              </a>
            ))}
          </nav>
          {small && (
            <span key={section} aria-hidden="true" className="pop flex items-center gap-2 truncate text-sm font-medium">
              <span className="size-1.5 shrink-0 rounded-full bg-accent" />
              {section || "Welcome"}
            </span>
          )}
        </div>

        <ThemeToggle className="ml-auto max-sm:hidden" />
        <a href="/login" className="nav-link shrink-0 px-2 text-sm text-white/80 hover:text-white max-sm:hidden">Log in</a>
      </div>
      {/* Small call to action just under the bar */}
      <a href="/signup" className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white shadow-[0_10px_24px_-12px_rgb(0_0_0/0.6)] transition-transform hover:scale-105 active:scale-95 dark:bg-white dark:text-[#111113]">
        Get started <span aria-hidden="true">→</span>
      </a>
    </header>
  );
}
