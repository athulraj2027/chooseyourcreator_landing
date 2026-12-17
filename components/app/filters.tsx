"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/format";

/**
 * The one filtering pattern for every list page (see "Filters" in CLAUDE.md):
 *  - filters are collapsed until the user asks for them, so a page opens calm;
 *  - the search box (if any) stays visible beside the "Filters" button;
 *  - the button shows how many filters are set, so a hidden filter is never a surprise;
 *  - dropdowns use FilterSelect, not the browser's native <select>.
 */
export function FilterPanel({
  lead,
  active,
  onClear,
  summary,
  children,
  className,
}: {
  /** Always-visible control beside the button, usually the search input. */
  lead?: ReactNode;
  /** How many filters differ from their defaults. */
  active: number;
  onClear: () => void;
  /** Short text on the button while collapsed on wider screens, e.g. "Last 30 days". */
  summary?: string;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={cn("card mb-6 p-3 sm:p-4", className)}>
      <div className="flex items-center gap-2">
        {lead && <div className="min-w-0 flex-1">{lead}</div>}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className={cn(
            "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors",
            !lead && "w-full justify-between sm:w-auto",
            active ? "border-pop/40 bg-pop-soft" : "border-line hover:bg-wash",
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="size-4" />
            <span className={cn(!!lead && "hidden sm:inline")}>Filters</span>
            {summary && !open && <span className="hidden font-normal text-muted sm:inline">· {summary}</span>}
            {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-pop text-[11px] font-semibold text-white">{active}</span>}
          </span>
          <ChevronDown className={cn("size-4 text-muted transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {open && (
        <div id={id} className="mt-4 space-y-4 border-t border-line pt-4">
          {children}
          <div className="flex justify-end gap-2">
            <button type="button" disabled={!active} onClick={onClear} className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted hover:bg-wash hover:text-ink disabled:cursor-not-allowed disabled:opacity-40">
              <RotateCcw className="size-4" /> Clear
            </button>
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost min-h-10">Hide filters</button>
          </div>
        </div>
      )}
    </div>
  );
}

export type FilterOption = { value: string; label: string };

/** A dropdown that matches the app: a button that opens a menu with a tick on the chosen row. */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
  icon,
  highlight,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: FilterOption[];
  /** Label of the "no filter" row (value ""). Leave out for a list that always has a choice, such as Sort. */
  allLabel?: string;
  icon?: ReactNode;
  /** Whether the current value counts as a set filter (violet). Defaults to "value is not empty". */
  highlight?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const chosen = options.find((o) => o.value === value);
  const on = highlight ?? !!value;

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

  const rows: FilterOption[] = allLabel === undefined ? options : [{ value: "", label: allLabel }, ...options];
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={cn("flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border px-3 text-left transition-colors", on ? "border-pop/40 bg-pop-soft" : "border-line bg-surface hover:bg-wash", open && "ring-2 ring-pop/30")}
      >
        {icon && <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", on ? "bg-pop text-white" : "bg-wash text-muted ring-1 ring-line")}>{icon}</span>}
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-muted">{label}</span>
          <span className="block truncate text-sm font-medium">{chosen?.label ?? allLabel ?? ""}</span>
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul id={id} role="listbox" aria-label={label} className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-xl">
          {rows.map((o) => {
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
