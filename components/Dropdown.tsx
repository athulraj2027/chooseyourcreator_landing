"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/format";

export type DropdownOption = {
  value: string;
  label: string;
  /** A second, muted line under the label. */
  description?: string | undefined;
  icon?: ReactNode;
};

const SEARCH_FROM = 8;
const MENU_MAX = 288;

/**
 * The app's dropdown for form fields (filters use FilterSelect, which shares the look).
 *  - wide screens: a card-like menu under the field, flipping above when there is no room;
 *  - phones: a bottom sheet with large rows, so nothing is tiny or hidden by the keyboard;
 *  - search appears by itself once there are many options;
 *  - keyboard: arrows, Home/End, Enter, Escape and type-to-jump; focus returns to the field.
 * It renders in a portal, so a modal or a scrolling form never clips it.
 */
export function Dropdown({
  id,
  value,
  onChange,
  options,
  placeholder = "Select…",
  label,
  invalid,
  disabled,
  className,
}: {
  id?: string | undefined;
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string | undefined;
  /** Used as the menu's title on phones and for screen readers. */
  label?: string | undefined;
  invalid?: boolean | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
}) {
  const auto = useId();
  const listId = `${auto}-list`;
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const searchBox = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; max: number } | null>(null);

  const chosen = value ? options.find((o) => o.value === value) : undefined;
  const searchable = options.length > SEARCH_FROM;
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q) || o.description?.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const close = (refocus = true) => {
    setOpen(false);
    setQuery("");
    if (refocus) trigger.current?.focus();
  };
  const pick = (v: string) => {
    haptic("tap");
    onChange(v);
    close();
  };

  // Place the menu next to the field (wide screens). Phones use the sheet and ignore this.
  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const place = () => {
      const r = trigger.current!.getBoundingClientRect();
      const below = window.innerHeight - r.bottom - 12;
      const above = r.top - 12;
      const up = below < 200 && above > below;
      setPos({ left: r.left, width: r.width, max: Math.min(MENU_MAX, up ? above : below), ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }) });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  // Start on the chosen row, and move focus into the menu.
  useEffect(() => {
    if (!open) return;
    haptic("tap");
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    if (searchable && window.matchMedia("(min-width: 640px)").matches) searchBox.current?.focus();
    else menu.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Click outside and Escape. Escape is caught before a surrounding modal sees it.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !trigger.current?.contains(t)) close(false);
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

  // Keep the highlighted row in view.
  useEffect(() => {
    if (open) menu.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onKeys = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(shown.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(shown.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = shown[active];
      if (o) pick(o.value);
    } else if (e.key === "Tab") {
      close(false);
    } else if (!searchable && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      // Type-to-jump on short lists, like a native select.
      const i = shown.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()));
      if (i >= 0) setActive(i);
    }
  };

  const title = label ?? placeholder;

  return (
    <>
      <button
        ref={trigger}
        id={id}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-invalid={invalid ? true : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={cn(
          "group flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl border bg-surface px-3.5 text-left text-base outline-none transition-all sm:text-sm",
          "border-line shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:border-ink/25 hover:bg-wash/60",
          "focus-visible:border-ink focus-visible:ring-4 focus-visible:ring-ink/10",
          open && "border-ink ring-4 ring-ink/10",
          invalid && "border-accent ring-2 ring-accent/20",
          "disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
      >
        {chosen?.icon && <span className="shrink-0 text-muted">{chosen.icon}</span>}
        <span className={cn("min-w-0 flex-1 truncate", !chosen && "text-muted/70")}>{chosen?.label ?? placeholder}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted transition-transform duration-200 group-hover:text-ink", open && "rotate-180 text-ink")} />
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[150]" data-dropdown>
            {/* Dim backdrop on phones only; on wide screens a click outside just closes it. */}
            <div className="dd-scrim absolute inset-0 bg-black/25 sm:hidden" onPointerDown={() => close(false)} />
            <div
              ref={menu}
              tabIndex={-1}
              onKeyDown={onKeys}
              style={pos ? { left: pos.left, width: pos.width, maxHeight: pos.max, ...(pos.top !== undefined ? { top: pos.top } : {}), ...(pos.bottom !== undefined ? { bottom: pos.bottom } : {}) } : undefined}
              className={cn(
                "dd-pop flex flex-col overflow-hidden border border-line bg-surface shadow-2xl outline-none",
                // phones: a sheet that rises from the bottom edge, like an iPhone action sheet
                "max-sm:fixed max-sm:!inset-x-0 max-sm:!bottom-0 max-sm:!top-auto max-sm:!w-auto max-sm:!max-h-[78svh] max-sm:rounded-t-[28px] max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]",
                // wide: anchored menu
                "sm:absolute sm:rounded-xl sm:shadow-[0_12px_40px_-8px_rgb(0_0_0/0.28)]",
              )}
            >
              <div className="relative flex items-center justify-between gap-3 px-4 pb-1 pt-3 sm:hidden">
                <span className="absolute left-1/2 top-2 h-1.5 w-11 -translate-x-1/2 rounded-full bg-line" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold">{title}</p>
                <button type="button" aria-label="Close" onClick={() => close()} className="mt-2 grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-wash hover:text-ink">
                  <X className="size-4" />
                </button>
              </div>
              {searchable && (
                <div className="relative border-b border-line p-2">
                  <Search className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                  <input
                    ref={searchBox}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActive(0);
                    }}
                    placeholder="Search…"
                    aria-label={`Search ${title}`}
                    className="min-h-10 w-full rounded-lg bg-wash pl-9 pr-3 text-base outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-ink/20 sm:text-sm"
                  />
                </div>
              )}
              <ul id={listId} role="listbox" aria-label={title} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
                {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No matches</li>}
                {shown.map((o, i) => {
                  const selected = o.value === value;
                  return (
                    <li key={o.value || "__empty"} role="option" aria-selected={selected} data-i={i}>
                      <button
                        type="button"
                        tabIndex={-1}
                        onMouseEnter={() => setActive(i)}
                        onClick={() => pick(o.value)}
                        className={cn(
                          "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors sm:min-h-11 sm:rounded-lg",
                          i === active && "bg-wash",
                          selected && "bg-wash",
                        )}
                      >
                        {o.icon && <span className={cn("shrink-0", selected ? "text-ink" : "text-muted")}>{o.icon}</span>}
                        <span className="min-w-0 flex-1">
                          <span className={cn("block truncate text-base sm:text-sm", selected ? "font-semibold" : "font-medium")}>{o.label}</span>
                          {o.description && <span className="mt-0.5 block text-xs leading-snug text-muted">{o.description}</span>}
                        </span>
                        {selected && <Check className="size-4 shrink-0" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
