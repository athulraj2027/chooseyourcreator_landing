"use client";

import { useEffect, useRef } from "react";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/format";

const ITEM = 52; // px per number
const VISIBLE = 5; // rows on screen; the middle one is selected

/**
 * A slot-machine style number wheel. Scroll, drag, use the arrow keys or click a number:
 * it snaps to one value at a time and the numbers shrink and fade away from the centre.
 */
export function WheelPicker({ min = 0, max = 0, values, value, onChange, label, step = 1, format, className, rowHeight = ITEM, textClass = "text-3xl" }: { min?: number; max?: number; /** The exact numbers on the wheel, ascending, when they aren't evenly spaced. Replaces min / max / step. */ values?: number[] | undefined; value: number; onChange: (n: number) => void; label: string; /** Distance between two numbers on the wheel (1000 for a budget in thousands). */ step?: number; /** How a number is written on the wheel, e.g. with thousands separators. */ format?: (n: number) => string; /** Replaces the default width (w-40). */ className?: string; /** Height of one row in px (default 52); smaller for a compact wheel. */ rowHeight?: number; /** Text size class for the numbers. */ textClass?: string }) {
  const item = rowHeight;
  const ref = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const frame = useRef(0);
  const lastScroll = useRef(0);
  const numbers = values ?? Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => min + i * step);
  const count = numbers.length;
  const indexOf = (v: number) => numbers.reduce((best, n, i) => (Math.abs(n - v) < Math.abs(numbers[best]! - v) ? i : best), 0);

  const paint = () => {
    const el = ref.current;
    if (!el) return;
    const pos = el.scrollTop / item; // fractional index at the centre
    // Only the rows near the centre can be seen, so long wheels stay cheap to repaint.
    for (let i = Math.max(0, Math.floor(pos) - 4); i <= Math.min(count - 1, Math.ceil(pos) + 4); i++) {
      const node = items.current[i];
      if (!node) continue;
      const d = Math.min(Math.abs(i - pos), 3);
      node.style.transform = `scale(${1 - d * 0.14}) rotateX(${(i - pos) * -18}deg)`;
      node.style.opacity = String(Math.max(0.12, 1 - d * 0.34));
      node.style.fontWeight = d < 0.5 ? "700" : "500";
    }
  };

  // Place the wheel at the current value (on mount and when it changes from outside).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = indexOf(value) * item;
    // Never fight the user mid-scroll; only sync when the wheel is at rest.
    if (performance.now() - lastScroll.current > 250 && Math.abs(el.scrollTop - target) > 1) el.scrollTo({ top: target, behavior: "instant" });
    paint();
  });

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function onScroll() {
    lastScroll.current = performance.now();
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      paint();
      const el = ref.current;
      if (!el) return;
      const next = numbers[Math.min(count - 1, Math.max(0, Math.round(el.scrollTop / item)))]!;
      if (next !== value) {
        haptic("tick");
        onChange(next);
      }
    });
  }

  function move(delta: number) {
    const next = Math.min(count - 1, Math.max(0, indexOf(value) + delta));
    ref.current?.scrollTo({ top: next * item, behavior: "smooth" });
  }

  return (
    <div className={cn("relative mx-auto select-none", className ?? "w-40")} style={{ height: item * VISIBLE }}>
      {/* the selection window */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-xl border border-ink/25 bg-ink/[0.06]" style={{ height: item }} />
      <div
        ref={ref}
        role="spinbutton"
        aria-label={label}
        aria-valuemin={numbers[0]}
        aria-valuemax={numbers[count - 1]}
        aria-valuenow={value}
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") (e.preventDefault(), move(1));
          if (e.key === "ArrowUp") (e.preventDefault(), move(-1));
          if (e.key === "PageDown") (e.preventDefault(), move(5));
          if (e.key === "PageUp") (e.preventDefault(), move(-5));
        }}
        className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
        style={{ perspective: 600, paddingBlock: item * Math.floor(VISIBLE / 2) }}
      >
        {numbers.map((n, i) => (
          <button
            key={n}
            ref={(node) => {
              items.current[i] = node;
            }}
            type="button"
            tabIndex={-1}
            onClick={() => move(i - indexOf(value))}
            className={cn("flex w-full snap-center items-center justify-center font-display tabular-nums will-change-transform", textClass)}
            style={{ height: item }}
          >
            {format ? format(n) : n}
          </button>
        ))}
      </div>
      {/* fade the top and bottom like a reel behind glass */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-xl bg-[linear-gradient(to_bottom,var(--paper)_0%,transparent_30%,transparent_70%,var(--paper)_100%)]" />
    </div>
  );
}
