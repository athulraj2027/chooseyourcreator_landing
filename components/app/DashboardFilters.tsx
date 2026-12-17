"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Calendar, Check, ChevronDown, Handshake, ListFilter, RotateCcw, Share2, SlidersHorizontal } from "lucide-react";
import { activeFilterCount, DEFAULT_FILTERS, PERIODS, type DashboardFilters, type Period } from "@/lib/dashboard";
import { cn, humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";

const AGREEMENT_STATUSES = ["PENDING_SIGNATURES", "PENDING_PAYMENT", "ACTIVE", "COMPLETED", "DISPUTED", "CANCELLED", "TERMINATED", "EXPIRED", "REFUNDED"];

type Option = { value: string; label: string };

/** A dropdown that matches the app instead of the browser's native list: a button that opens a menu with a tick on the chosen row. */
function Dropdown({ label, icon, value, onChange, options, allLabel }: { label: string; icon: ReactNode; value: string; onChange: (v: string) => void; options: Option[]; allLabel: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const chosen = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const all: Option[] = [{ value: "", label: allLabel }, ...options];
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border px-3 text-left transition-colors",
          chosen ? "border-pop/40 bg-pop-soft" : "border-line bg-surface hover:bg-wash",
          open && "ring-2 ring-pop/30",
        )}
      >
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", chosen ? "bg-pop text-white" : "bg-wash text-muted ring-1 ring-line")}>{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-muted">{label}</span>
          <span className="block truncate text-sm font-medium">{chosen?.label ?? allLabel}</span>
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul id={id} role="listbox" aria-label={label} className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-xl">
          {all.map((o) => {
            const selected = o.value === value;
            return (
              <li key={o.value || "all"} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className={cn("flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm transition-colors", selected ? "bg-pop-soft font-medium text-pop-dark dark:text-pop" : "hover:bg-wash")}
                >
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  {selected && <Check className="size-4 shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Filter bar for the dashboard. The period is a segmented control that scrolls sideways on a phone; the
 * other filters sit in a panel that the "Filters" button opens (always open from `md` up).
 */
export function DashboardFilterBar({ value, onChange }: { value: DashboardFilters; onChange: (next: DashboardFilters) => void }) {
  const { options } = useMeta();
  const [open, setOpen] = useState(false);
  const set = <K extends keyof DashboardFilters>(key: K, v: DashboardFilters[K]) => onChange({ ...value, [key]: v });
  const extra = activeFilterCount(value);
  const changed = JSON.stringify(value) !== JSON.stringify(DEFAULT_FILTERS);
  const badRange = value.period === "custom" && value.from && value.to && value.from > value.to;

  return (
    <div className="mb-6 rounded-2xl border border-line bg-surface p-3 shadow-sm sm:p-4">
      <div className="flex items-center gap-2">
        <div role="radiogroup" aria-label="Time period" className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto rounded-full bg-wash p-1 ring-1 ring-line">
          {PERIODS.map((p) => {
            const on = value.period === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set("period", p.id as Period)}
                className={cn("min-h-10 shrink-0 cursor-pointer rounded-full px-3.5 text-sm font-medium transition-all", on ? "bg-ink text-on-ink shadow-sm" : "text-muted hover:text-ink")}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className={cn("inline-flex min-h-12 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors md:hidden", extra ? "border-pop/40 bg-pop-soft" : "border-line hover:bg-wash")}
        >
          <SlidersHorizontal className="size-4" />
          <span className="sr-only sm:not-sr-only">Filters</span>
          {extra > 0 && <span className="grid size-5 place-items-center rounded-full bg-pop text-[11px] font-semibold text-white">{extra}</span>}
        </button>
      </div>

      <div className={cn("mt-3 gap-3", open ? "grid" : "hidden", "md:grid md:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto]")}>
        <Dropdown label="Platform" icon={<Share2 className="size-4" />} value={value.platform} onChange={(v) => set("platform", v as DashboardFilters["platform"])} options={options("platforms")} allLabel="All platforms" />
        <Dropdown label="Agreement status" icon={<ListFilter className="size-4" />} value={value.agreementStatus} onChange={(v) => set("agreementStatus", v)} options={AGREEMENT_STATUSES.map((s) => ({ value: s, label: humanize(s) }))} allLabel="Any status" />
        <Dropdown label="Deal type" icon={<Handshake className="size-4" />} value={value.compensation} onChange={(v) => set("compensation", v)} options={options("campaignCompensationTypes")} allLabel="Paid or barter" />
        <button
          type="button"
          disabled={!changed}
          onClick={() => onChange(DEFAULT_FILTERS)}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-medium text-muted transition-colors hover:bg-wash hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 md:col-span-3 lg:col-span-1"
        >
          <RotateCcw className="size-4" /> Reset
        </button>
      </div>

      {value.period === "custom" && (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
          {(["from", "to"] as const).map((k) => (
            <label key={k} className="block">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted">{k === "from" ? "From" : "To"}</span>
              <span className="relative block">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input
                  type="date"
                  value={value[k]}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => set(k, e.target.value)}
                  aria-invalid={badRange ? true : undefined}
                  className="min-h-12 w-full rounded-xl border border-line bg-surface pl-9 pr-2 text-base outline-none transition-colors focus:border-pop focus:ring-2 focus:ring-pop/30 aria-[invalid=true]:border-accent sm:text-sm"
                />
              </span>
            </label>
          ))}
          {badRange && <p className="col-span-2 text-xs text-accent">The start date must be before the end date.</p>}
        </div>
      )}
    </div>
  );
}
