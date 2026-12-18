"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IndianRupee, Users, X } from "lucide-react";
import { WheelPicker } from "@/components/WheelPicker";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/format";

const STEP = 1000;
const MAX = 1_000_000;
const group = (n: number) => n.toLocaleString("en-IN");

/**
 * A budget chosen on a scroll wheel in thousands (₹1,000 at a time), like the age wheel in signup.
 * The value travels as a plain digit string ("25000", or "" for not set), so forms keep their existing state.
 * Phones get a bottom sheet; wide screens a card under the field.
 */
export function BudgetPicker({ id, value, onChange, label, currency = "INR", optional, invalid, className, count, min: minBound, max: maxBound }: { /** Lowest / highest amount the wheel offers, so a maximum can never be set below its minimum. */ min?: number | undefined; max?: number | undefined; /** Pick a whole number from 1 up (a creator count) instead of a budget in thousands. */ count?: { min: number; max: number; initial: number; unit: string } | undefined; id?: string | undefined; value: string; onChange: (v: string) => void; label?: string | undefined; currency?: string | undefined; optional?: boolean | undefined; invalid?: boolean | undefined; className?: string | undefined }) {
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
  const show = (n: number) => (count ? `${n} ${n === 1 ? count.unit : count.unit + "s"}` : `${symbol} ${group(n)}`);
  const has = value.trim() !== "" && Number.isFinite(Number(value));

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };
  const openIt = () => {
    setDraft(Math.min(hi, Math.max(lo, has ? Number(value) : (count?.initial ?? 10_000))));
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
        {count ? <Users className={cn("size-4 shrink-0", has ? "text-ink" : "text-muted")} /> : <IndianRupee className={cn("size-4 shrink-0", has ? "text-ink" : "text-muted")} />}
        <span className={cn("min-w-0 flex-1 truncate tabular-nums", !has && "text-muted/70")}>{has ? show(Number(value)) : optional ? "Not set" : count ? "Choose number" : "Choose amount"}</span>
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
                  <p className="text-xs text-muted">{count ? "Scroll to pick a number" : "Scroll to pick, in thousands"}</p>
                </div>
                <button type="button" aria-label="Close" onClick={() => close()} className="grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-wash hover:text-ink">
                  <X className="size-4" />
                </button>
              </div>
              <WheelPicker className="w-full" rowHeight={small ? 38 : 52} textClass={small ? "text-lg" : "text-3xl"} label={label ?? "Budget"} min={lo} max={hi} step={step} value={draft} onChange={setDraft} format={count ? String : show} />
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
