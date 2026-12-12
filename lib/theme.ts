"use client";

import gsap from "gsap";
import { useSyncExternalStore } from "react";

/** The theme is the `dark` class on <html>; the script in layout.tsx sets it before first paint. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

export function useIsDark() {
  return useSyncExternalStore(subscribe, () => document.documentElement.classList.contains("dark"), () => false);
}

function apply(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {
    // Private browsing: the choice just isn't remembered.
  }
}

let switching = false;

/** A circle of the new theme's background grows from (x, y), the theme swaps under it, then it fades. */
export function toggleTheme(x: number, y: number) {
  if (switching) return;
  const dark = !document.documentElement.classList.contains("dark");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply(dark);
  switching = true;

  const cover = document.createElement("div");
  cover.setAttribute("aria-hidden", "true");
  cover.style.cssText = `position:fixed;inset:0;z-index:100;pointer-events:none;background:${dark ? "#0e0e11" : "#ffffff"}`;
  document.body.appendChild(cover);
  // Far enough to reach the furthest corner.
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  gsap
    .timeline({
      onComplete: () => {
        cover.remove();
        switching = false;
      },
    })
    .fromTo(cover, { clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${reach}px at ${x}px ${y}px)`, duration: 0.55, ease: "power2.in" })
    .add(() => apply(dark))
    // A short hold lets the 3D pictures redraw in their new colours.
    .to(cover, { opacity: 0, duration: 0.45, ease: "power2.out" }, "+=0.15");
}
