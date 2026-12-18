"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/format";

/** Dates travel as "YYYY-MM-DD" strings, exactly what <input type="date"> used, so callers did not change shape. */
const pad = (n: number) => String(n).padStart(2, "0");
const toStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromStr = (s: string): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
};
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const nice = (s: string) => {
  const d = fromStr(s);
  return d ? d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "";
};

/**
 * The app's date picker: a month grid with quick presets, month/year jump, and keyboard control.
 * On phones it opens as a bottom sheet; on wide screens as a card under the field.
 * `min` / `max` ("YYYY-MM-DD") grey out days that cannot be chosen.
 */
export function DatePicker({
  id,
  value,
  onChange,
  min,
  max,
  placeholder = "Choose a date",
  label,
  invalid,
  clearable,
  className,
}: {
  id?: string | undefined;
  value: string;
  onChange: (value: string) => void;
  min?: string | undefined;
  max?: string | undefined;
  placeholder?: string | undefined;
  label?: string | undefined;
  invalid?: boolean | undefined;
  /** Show a Clear button, for optional dates. */
  clearable?: boolean | undefined;
  className?: string | undefined;
}) {
  const auto = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => fromStr(value) ?? new Date());
  const [focus, setFocus] = useState(() => fromStr(value) ?? new Date());
  const [picking, setPicking] = useState<"day" | "month">("day");
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number } | null>(null);

  const today = new Date();
  const todayStr = toStr(today);
  const selected = fromStr(value);
  const lo = min ?? "";
  const hi = max ?? "";
  const blocked = (s: string) => (lo !== "" && s < lo) || (hi !== "" && s > hi);

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };
  const choose = (s: string) => {
    if (blocked(s)) return;
    haptic("tap");
    onChange(s);
    close();
  };

  const openIt = () => {
    const start = fromStr(value) ?? new Date();
    setView(new Date(start.getFullYear(), start.getMonth(), 1));
    setFocus(start);
    setPicking("day");
    haptic("tap");
    setOpen(true);
  };

  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const place = () => {
      const r = trigger.current!.getBoundingClientRect();
      const W = 288;
      const left = Math.max(8, Math.min(r.left, window.innerWidth - W - 8));
      const below = window.innerHeight - r.bottom;
      const up = below < 380 && r.top > below;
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
    if (open) panel.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !trigger.current?.contains(t)) close(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close();
    };
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", esc, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const go = (d: Date) => {
    setFocus(d);
    setView(new Date(d.getFullYear(), d.getMonth(), 1));
  };
  const onKeys = (e: React.KeyboardEvent) => {
    if (picking !== "day") return;
    const k = e.key;
    if (k === "ArrowLeft") go(addDays(focus, -1));
    else if (k === "ArrowRight") go(addDays(focus, 1));
    else if (k === "ArrowUp") go(addDays(focus, -7));
    else if (k === "ArrowDown") go(addDays(focus, 7));
    else if (k === "PageUp") go(new Date(focus.getFullYear(), focus.getMonth() - 1, focus.getDate()));
    else if (k === "PageDown") go(new Date(focus.getFullYear(), focus.getMonth() + 1, focus.getDate()));
    else if (k === "Home") go(addDays(focus, -((focus.getDay() + 6) % 7)));
    else if (k === "End") go(addDays(focus, 6 - ((focus.getDay() + 6) % 7)));
    else if (k === "Enter" && (e.target as HTMLElement).dataset.day === undefined) choose(toStr(focus));
    else return;
    e.preventDefault();
  };

  // Mon-first grid of 6 weeks.
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7;
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i - lead));

  const presets: { label: string; date: Date }[] = [
    { label: "Today", date: today },
    { label: "Tomorrow", date: addDays(today, 1) },
    { label: "In a week", date: addDays(today, 7) },
    { label: "In a month", date: new Date(today.getFullYear(), today.getMonth() + 1, today.getDate()) },
  ].filter((p) => !blocked(toStr(p.date)));

  const years = Array.from({ length: 12 }, (_, i) => view.getFullYear() - 4 + i);

  return (
    <>
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={invalid ? true : undefined}
        onClick={() => (open ? close(false) : openIt())}
        className={cn(
          "group flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl border bg-surface px-3.5 text-left text-base outline-none transition-all sm:text-sm",
          "border-line shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:border-ink/25 hover:bg-wash/60",
          "focus-visible:border-ink focus-visible:ring-4 focus-visible:ring-ink/10",
          open && "border-ink ring-4 ring-ink/10",
          invalid && "border-accent ring-2 ring-accent/20",
          className,
        )}
      >
        <CalendarDays className={cn("size-4 shrink-0 transition-colors", open || value ? "text-ink" : "text-muted")} />
        <span className={cn("min-w-0 flex-1 truncate", !value && "text-muted/70")}>{value ? nice(value) : placeholder}</span>
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[150]">
            <div className="dd-scrim absolute inset-0 bg-black/25 sm:hidden" onPointerDown={() => close(false)} />
            <div
              ref={panel}
              tabIndex={-1}
              role="dialog"
              aria-label={label ?? placeholder}
              onKeyDown={onKeys}
              style={pos ? { left: pos.left, ...(pos.top !== undefined ? { top: pos.top } : {}), ...(pos.bottom !== undefined ? { bottom: pos.bottom } : {}) } : undefined}
              className={cn(
                "dd-pop flex flex-col gap-2.5 border border-line bg-surface p-4 shadow-2xl outline-none sm:gap-2 sm:p-3",
                "max-sm:!inset-x-0 max-sm:!bottom-0 max-sm:!top-auto max-sm:absolute max-sm:max-h-[90svh] max-sm:overflow-y-auto max-sm:rounded-t-[28px] max-sm:pb-[calc(1rem+env(safe-area-inset-bottom))]",
                "sm:absolute sm:w-72 sm:rounded-2xl sm:shadow-[0_16px_48px_-8px_rgb(0_0_0/0.3)]",
              )}
            >
              <div className="relative flex items-center justify-between sm:hidden">
                <span className="absolute -top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-line" aria-hidden="true" />
                <p className="mt-1 text-sm font-semibold">{label ?? placeholder}</p>
                <button type="button" aria-label="Close" onClick={() => close()} className="mt-1 grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-wash hover:text-ink">
                  <X className="size-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-1">
                <button type="button" aria-label="Previous month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="grid size-10 cursor-pointer place-items-center rounded-lg text-muted hover:bg-wash hover:text-ink sm:size-8">
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPicking((p) => (p === "day" ? "month" : "day"))}
                  aria-label="Choose month and year"
                  className="min-h-10 cursor-pointer rounded-lg px-3 text-sm font-semibold hover:bg-wash sm:min-h-8"
                >
                  {MONTHS[view.getMonth()]} {view.getFullYear()}
                </button>
                <button type="button" aria-label="Next month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} className="grid size-10 cursor-pointer place-items-center rounded-lg text-muted hover:bg-wash hover:text-ink sm:size-8">
                  <ChevronRight className="size-5" />
                </button>
              </div>

              {picking === "month" ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-1.5">
                    {years.map((y) => (
                      <button key={y} type="button" onClick={() => setView(new Date(y, view.getMonth(), 1))} className={cn("min-h-10 cursor-pointer rounded-lg text-sm font-medium transition-colors", y === view.getFullYear() ? "bg-ink text-on-ink" : "hover:bg-wash")}>
                        {y}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {MONTHS.map((m, i) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setView(new Date(view.getFullYear(), i, 1));
                          setPicking("day");
                        }}
                        className={cn("min-h-11 cursor-pointer rounded-lg text-sm font-medium transition-colors", i === view.getMonth() ? "bg-wash font-semibold ring-1 ring-ink/40" : "hover:bg-wash")}
                      >
                        {m.slice(0, 3)}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div role="grid" aria-label={`${MONTHS[view.getMonth()]} ${view.getFullYear()}`}>
                  <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium uppercase tracking-wide text-muted">
                    {WEEK.map((w) => (
                      <span key={w} className="py-1 sm:py-0.5">{w}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-y-1">
                    {cells.map((d) => {
                      const s = toStr(d);
                      const inMonth = d.getMonth() === view.getMonth();
                      const isSel = s === value;
                      const isToday = s === todayStr;
                      const off = blocked(s);
                      return (
                        <button
                          key={s}
                          type="button"
                          data-day={s}
                          role="gridcell"
                          aria-selected={isSel}
                          aria-current={isToday ? "date" : undefined}
                          aria-label={d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                          disabled={off}
                          tabIndex={s === toStr(focus) ? 0 : -1}
                          onClick={() => choose(s)}
                          onMouseEnter={() => !off && setFocus(d)}
                          className={cn(
                            "mx-auto grid size-10 cursor-pointer place-items-center rounded-full text-sm sm:size-8 sm:text-[13px] tabular-nums transition-all duration-150",
                            !inMonth && "text-muted/45",
                            !isSel && !off && "hover:bg-wash",
                            isToday && !isSel && "font-semibold ring-1 ring-ink/50",
                            isSel && "bg-ink font-semibold text-on-ink",
                            off && "cursor-not-allowed text-muted/30 line-through decoration-muted/30",
                            s === toStr(focus) && !isSel && "outline outline-2 outline-ink/30",
                          )}
                        >
                          {d.getDate()}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                {presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => choose(toStr(p.date))}
                    className={cn("min-h-9 cursor-pointer rounded-full border px-3 text-xs sm:min-h-8 font-medium transition-colors", toStr(p.date) === value ? "border-ink bg-wash font-semibold" : "border-line hover:bg-wash")}
                  >
                    {p.label}
                  </button>
                ))}
                {clearable && value && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange("");
                      close();
                    }}
                    className="ml-auto min-h-9 cursor-pointer rounded-full px-3 text-xs font-medium text-muted hover:bg-wash hover:text-ink"
                  >
                    Clear
                  </button>
                )}
              </div>
              <span className="sr-only" id={`${auto}-hint`}>Use arrow keys to move between days, Enter to choose, Page Up and Page Down to change month.</span>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
