"use client";

import { useRouter } from "next/navigation";
import { useCallback, useSyncExternalStore, type ReactNode } from "react";
import { LayoutGrid, Table2 } from "lucide-react";
import { cn } from "@/lib/format";

/**
 * The one "show this data as a grid or a table" pattern for list pages:
 *  - `useViewMode(key, fallback)` remembers the choice per page (localStorage), so it survives reloads;
 *  - `ViewBar` is the row above the results: the count on the left, the Grid / Table switch on the right;
 *  - `DataView` renders the same items either as cards in a grid or as a table that scrolls inside its own box.
 */
export type ViewMode = "grid" | "table";

const KEY = (k: string) => `cyc_view:${k}`;
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function read(key: string): ViewMode | null {
  try {
    const v = localStorage.getItem(KEY(key));
    return v === "grid" || v === "table" ? v : null;
  } catch {
    return null;
  }
}

/** The chosen view for a page. `fallback` is what the page showed before the user chose (and on the server). */
export function useViewMode(key: string, fallback: ViewMode = "grid"): [ViewMode, (m: ViewMode) => void] {
  const mode = useSyncExternalStore(subscribe, () => read(key) ?? fallback, () => fallback);
  const set = useCallback(
    (m: ViewMode) => {
      try {
        localStorage.setItem(KEY(key), m);
      } catch {
        // Private browsing: the choice lasts until the page is reloaded.
      }
      listeners.forEach((l) => l());
    },
    [key],
  );
  return [mode, set];
}

/** Segmented Grid / Table switch. */
export function ViewToggle({ value, onChange, className }: { value: ViewMode; onChange: (m: ViewMode) => void; className?: string }) {
  const options: { id: ViewMode; label: string; icon: ReactNode }[] = [
    { id: "grid", label: "Grid", icon: <LayoutGrid className="size-4" /> },
    { id: "table", label: "Table", icon: <Table2 className="size-4" /> },
  ];
  return (
    <div role="group" aria-label="View as" className={cn("inline-flex shrink-0 rounded-lg border border-line bg-surface p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          aria-label={`${o.label} view`}
          title={`${o.label} view`}
          onClick={() => onChange(o.id)}
          className={cn(
            "inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors sm:px-3",
            value === o.id ? "bg-ink text-on-ink" : "text-muted hover:bg-wash hover:text-ink",
          )}
        >
          {o.icon}
          <span className="hidden sm:inline">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** The line above a list: a count (or any text) on the left, the view switch on the right. */
export function ViewBar({ children, mode, onMode }: { children?: ReactNode; mode: ViewMode; onMode: (m: ViewMode) => void }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <p className="min-w-0 text-xs text-muted">{children}</p>
      <ViewToggle value={mode} onChange={onMode} />
    </div>
  );
}

export type Column<T> = {
  key: string;
  header: string;
  cell: (item: T) => ReactNode;
  /** Right-align numbers and actions. */
  align?: "right";
  /** Extra classes for the cell, e.g. `min-w-56` for a column that needs room. */
  className?: string;
};

/**
 * Items as a grid of cards or as a table.
 * `rowHref` makes a whole table row open that page (clicks on links and buttons inside still work as themselves).
 */
export function DataView<T>({
  items,
  mode,
  getKey,
  renderCard,
  columns,
  rowHref,
  gridClassName = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3",
}: {
  items: T[];
  mode: ViewMode;
  getKey: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  columns: Column<T>[];
  rowHref?: (item: T) => string;
  gridClassName?: string;
}) {
  const router = useRouter();
  if (mode === "grid") {
    return (
      <div className={gridClassName}>
        {items.map((it) => (
          <div key={getKey(it)} className="contents">
            {renderCard(it)}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="card overflow-x-auto !p-0">
      <table className="w-full min-w-max text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-wash text-[11px] font-medium uppercase tracking-wide text-muted">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn("whitespace-nowrap px-4 py-3 font-medium", c.align === "right" && "text-right")}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {items.map((it) => {
            const href = rowHref?.(it);
            return (
              <tr
                key={getKey(it)}
                onClick={
                  href
                    ? (e) => {
                        if ((e.target as HTMLElement).closest("a,button,input,label,select,textarea")) return;
                        router.push(href);
                      }
                    : undefined
                }
                className={cn("align-middle", href && "cursor-pointer hover:bg-wash")}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-4 py-3", c.align === "right" && "text-right", c.className)}>
                    {c.cell(it)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
