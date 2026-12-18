"use client";

/**
 * Light haptic feedback through the Vibration API.
 * It works in Chrome on Android. iPhone Safari does not offer the API, so there it quietly does nothing.
 * It is skipped for people who asked for reduced motion, and ticks are rate-limited so a fast scroll stays smooth.
 */
export type Haptic = "tick" | "tap" | "success" | "warning";

const PATTERNS: Record<Haptic, number | number[]> = {
  tick: 6, // one step on a wheel
  tap: 12, // a sheet or menu opening, an option chosen
  success: [10, 40, 14],
  warning: [24, 50, 24],
};

let last = 0;

export function haptic(kind: Haptic = "tap") {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const now = performance.now();
  if (kind === "tick" && now - last < 35) return;
  last = now;
  navigator.vibrate(PATTERNS[kind]);
}
