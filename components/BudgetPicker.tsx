"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, IndianRupee, Percent, Users, X } from "lucide-react";
import { WheelPicker } from "@/components/WheelPicker";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/format";

const STEP = 1000;
const MAX = 1_000_000;
const group = (n: number) => n.toLocaleString("en-IN");

const range = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);
/** Audience sizes span 100 to 50 million, so the gap between two numbers grows with them. */
const AUDIENCE = [100, 250, 500, ...range(1_000, 10_000, 1_000), ...range(15_000, 100_000, 5_000), ...range(125_000, 500_000, 25_000), ...range(550_000, 1_000_000, 50_000), ...range(1_500_000, 10_000_000, 500_000), ...range(15_000_000, 50_000_000, 5_000_000)];

/** Numbers that are neither money nor a simple count. */
export const SCALES = {
  followers: { values: AUDIENCE, initial: 10_000, format: group, icon: Users },
  views: { values: AUDIENCE, initial: 5_000, format: group, icon: Eye },
  engagement: { values: [...range(0.5, 20, 0.5), ...range(25, 100, 5)], initial: 3, format: (n: number) => `${n}%`, icon: Percent },
} as const;
export type Scale = keyof typeof SCALES;

/**
 * A budget chosen on a scroll wheel in thousands (₹1,000 at a time), like the age wheel in signup.
 * The value travels as a plain digit string ("25000", or "" for not set), so forms keep their existing state.
 * Phones get a bottom sheet; wide screens a card under the field.
 */
export function BudgetPicker({ id, value, onChange, label, currency = "INR", optional, invalid, className, count, scale, min: minBound, max: maxBound }: { /** Pick from a fixed list of numbers (followers, views, engagement) instead. */ scale?: Scale | undefined; /** Lowest / highest amount the wheel offers, so a maximum can never be set below its minimum. */ min?: number | undefined; max?: number | undefined; /** Pick a whole number from 1 up (a creator count) instead of a budget in thousands. */ count?: { min: number; max: number; initial: number; unit: string } | undefined; id?: string | undefined; value: string; onChange: (v: string) => void; label?: string | undefined; currency?: string | undefined; optional?: boolean | undefined; invalid?: boolean | undefined; className?: string | undefined }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(0);
  const [small, setSmall] = useState(false); // wide screens get a more compact wheel
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number } | null>(null);
  const symbol = currency === "INR" ? "₹" : currency;
  const lo = count?.min ?? Math.max(0, minBound ?? 0);
  const hi = Math.max(lo, count?.max ?? Math.min(MAX, maxBound ?? MAX));
  const step = count ? 1 : STEP;
  const preset = scale ? SCALES[scale] : undefined;
  const show = (n: number) => (preset ? preset.format(n) : count ? `${n} ${n === 1 ? count.unit : count.unit + "s"}` : `${symbol} ${group(n)}`);
  const has = value.trim() !== "" && Number.isFinite(Number(value));
  // A saved value that isn't on the list stays on the wheel, so opening and confirming never changes it.
  let values: number[] | undefined;
  const keep = (list: number[]) => (has && !list.includes(Number(value)) ? [...list, Number(value)].sort((a, b) => a - b) : list);
  if (!preset && !count && has && (Number(value) - lo) % STEP !== 0) {
    // A saved amount between two thousands (a rate of 2,500) gets its own place on the wheel.
    values = keep(Array.from({ length: Math.floor((hi - lo) / STEP) + 1 }, (_, i) => lo + i * STEP));
  } else if (preset) {
    const all = keep([...preset.values]);
    const inRange = all.filter((n) => n >= (minBound ?? -Infinity) && n <= (maxBound ?? Infinity));
    values = inRange.length ? inRange : all;
  }
  const Icon = preset?.icon ?? (count ? Users : IndianRupee);

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };
  const openIt = () => {
    const start = has ? Number(value) : (preset?.initial ?? count?.initial ?? 10_000);
    setDraft(values ? values.reduce((a, b) => (Math.abs(b - start) < Math.abs(a - start) ? b : a)) : Math.min(hi, Math.max(lo, start)));
    setSmall(window.matchMedia("(min-width: 640px)").matches);
    haptic("tap");
    setOpen(true);
  };
  const done = () => {
    haptic("success");
    onChange(String(draft));
    close();
  };

  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const place = () => {
      const r = trigger.current!.getBoundingClientRect();
      const W = 240;
      const left = Math.max(8, Math.min(r.left, window.innerWidth - W - 8));
      const below = window.innerHeight - r.bottom;
      const up = below < 440 && r.top > below;
      setPos({ left, ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }) });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !trigger.current?.contains(t)) close(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      } else if (e.key === "Enter" && panel.current?.contains(document.activeElement)) {
        e.preventDefault();
        done();
      }
    };
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", key, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, draft]);

  return (
    <>
      <button
        ref={trigger}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={invalid ? true : undefined}
        onClick={() => (open ? close(false) : openIt())}
        className={cn(
          "group flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border bg-surface px-3.5 text-left text-base outline-none transition-all sm:text-sm",
          "border-line shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:border-ink/25 hover:bg-wash/60",
          "focus-visible:border-ink focus-visible:ring-4 focus-visible:ring-ink/10",
          open && "border-ink ring-4 ring-ink/10",
          invalid && "border-accent ring-2 ring-accent/20",
          className,
        )}
      >
        <Icon className={cn("size-4 shrink-0", has ? "text-ink" : "text-muted")} />
        <span className={cn("min-w-0 flex-1 truncate tabular-nums", !has && "text-muted/70")}>{has ? show(Number(value)) : preset ? "No limit" : optional ? "Not set" : count ? "Choose number" : "Choose amount"}</span>
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[150]">
            <div className="dd-scrim absolute inset-0 bg-black/25 sm:hidden" onPointerDown={() => close(false)} />
            <div
              ref={panel}
              role="dialog"
              aria-label={label ?? "Budget"}
              style={pos ? { left: pos.left, ...(pos.top !== undefined ? { top: pos.top } : {}), ...(pos.bottom !== undefined ? { bottom: pos.bottom } : {}) } : undefined}
              className="dd-pop flex flex-col gap-3 border border-line bg-surface p-4 shadow-2xl max-sm:fixed max-sm:!inset-x-0 max-sm:!bottom-0 max-sm:!top-auto max-sm:rounded-t-[28px] max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] sm:absolute sm:w-60 sm:rounded-2xl sm:p-3 sm:shadow-[0_16px_48px_-8px_rgb(0_0_0/0.3)]"
            >
              <div className="relative flex items-center justify-between">
                <span className="absolute -top-2 left-1/2 h-1.5 w-11 -translate-x-1/2 rounded-full bg-line sm:hidden" aria-hidden="true" />
                <div className="mt-1 sm:mt-0">
                  <p className="text-sm font-semibold">{label ?? "Budget"}</p>
                  <p className="text-xs text-muted">{count || preset ? "Scroll to pick a number" : "Scroll to pick, in thousands"}</p>
                </div>
                <button type="button" aria-label="Close" onClick={() => close()} className="grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-wash hover:text-ink">
                  <X className="size-4" />
                </button>
              </div>
              <WheelPicker className="w-full" rowHeight={small ? 38 : 52} textClass={small ? "text-lg" : "text-3xl"} label={label ?? "Budget"} min={lo} max={hi} step={step} values={values} value={draft} onChange={setDraft} format={count ? String : show} />
              <div className="flex gap-2">
                {optional && has && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange("");
                      close();
                    }}
                    className="btn-ghost min-h-11 flex-1"
                  >
                    Clear
                  </button>
                )}
                <button type="button" onClick={done} className="btn-primary min-h-11 flex-1">
                  Done · {show(draft)}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
