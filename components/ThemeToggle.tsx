"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";
import { toggleTheme, useIsDark } from "@/lib/theme";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const dark = useIsDark();
  const button = useRef<HTMLButtonElement>(null);

  // The new icon spins in.
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo("svg", { rotate: -180, scale: 0.2 }, { rotate: 0, scale: 1, duration: 0.7, ease: "back.out(2)" });
    },
    { scope: button, dependencies: [dark] },
  );

  return (
    <button
      ref={button}
      type="button"
      onClick={() => {
        const box = button.current!.getBoundingClientRect();
        toggleTheme(box.left + box.width / 2, box.top + box.height / 2);
      }}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={`grid size-10 shrink-0 cursor-pointer place-items-center rounded-full transition-transform duration-300 hover:rotate-12 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark ? (
          <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500Z" />
        )}
      </svg>
    </button>
  );
}
