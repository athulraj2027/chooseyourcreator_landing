"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/format";

const ITEM = 52; // px per number
const VISIBLE = 5; // rows on screen; the middle one is selected

/**
 * A slot-machine style number wheel. Scroll, drag, use the arrow keys or click a number:
 * it snaps to one value at a time and the numbers shrink and fade away from the centre.
 */
export function WheelPicker({ min, max, value, onChange, label }: { min: number; max: number; value: number; onChange: (n: number) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const frame = useRef(0);
  const lastScroll = useRef(0);
  const numbers = Array.from({ length: max - min + 1 }, (_, i) => min + i);

  const paint = () => {
    const el = ref.current;
    if (!el) return;
    const pos = el.scrollTop / ITEM; // fractional index at the centre
    items.current.forEach((node, i) => {
      if (!node) return;
      const d = Math.min(Math.abs(i - pos), 3);
      node.style.transform = `scale(${1 - d * 0.14}) rotateX(${(i - pos) * -18}deg)`;
      node.style.opacity = String(Math.max(0.12, 1 - d * 0.34));
      node.style.fontWeight = d < 0.5 ? "700" : "500";
    });
  };

  // Place the wheel at the current value (on mount and when it changes from outside).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = (value - min) * ITEM;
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
      const next = Math.min(max, Math.max(min, min + Math.round(el.scrollTop / ITEM)));
      if (next !== value) onChange(next);
    });
  }

  function move(delta: number) {
    const next = Math.min(max, Math.max(min, value + delta));
    ref.current?.scrollTo({ top: (next - min) * ITEM, behavior: "smooth" });
  }

  return (
    <div className="relative mx-auto w-40 select-none" style={{ height: ITEM * VISIBLE }}>
      {/* the selection window */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-xl border border-ink/25 bg-ink/[0.06]" style={{ height: ITEM }} />
      <div
        ref={ref}
        role="spinbutton"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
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
        style={{ perspective: 600, paddingBlock: ITEM * Math.floor(VISIBLE / 2) }}
      >
        {numbers.map((n, i) => (
          <button
            key={n}
            ref={(node) => {
              items.current[i] = node;
            }}
            type="button"
            tabIndex={-1}
            onClick={() => move(n - value)}
            className={cn("flex w-full snap-center items-center justify-center font-display text-3xl tabular-nums will-change-transform")}
            style={{ height: ITEM }}
          >
            {n}
          </button>
        ))}
      </div>
      {/* fade the top and bottom like a reel behind glass */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-xl bg-[linear-gradient(to_bottom,var(--paper)_0%,transparent_30%,transparent_70%,var(--paper)_100%)]" />
    </div>
  );
}
