"use client";

import { Calendar, Handshake, ListFilter, Megaphone, Share2 } from "lucide-react";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { activeFilterCount, DEFAULT_FILTERS, PERIODS, type DashboardFilters, type Period } from "@/lib/dashboard";
import { cn, humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";

const AGREEMENT_STATUSES = ["DRAFT", "PENDING_SIGNATURES", "PENDING_PAYMENT", "ACTIVE", "COMPLETED", "DISPUTED", "CANCELLED", "TERMINATED", "EXPIRED", "REFUNDED"];

/** Dashboard filters, collapsed by default. The button names the current period so the page still says what it shows. */
export function DashboardFilterBar({ value, onChange, campaigns }: { value: DashboardFilters; onChange: (next: DashboardFilters) => void; /** Brands pass their campaigns to get a Campaign filter. */ campaigns?: { value: string; label: string }[] }) {
  const { options } = useMeta();
  const set = <K extends keyof DashboardFilters>(key: K, v: DashboardFilters[K]) => onChange({ ...value, [key]: v });
  const badRange = value.period === "custom" && value.from && value.to && value.from > value.to;
  const period = PERIODS.find((p) => p.id === value.period)?.label ?? "";

  return (
    <FilterPanel active={activeFilterCount(value)} onClear={() => onChange(DEFAULT_FILTERS)} summary={value.period === "all" ? "All time" : value.period === "custom" ? "Custom dates" : `Last ${period.toLowerCase()}`}>
      <div role="radiogroup" aria-label="Time period" className="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-wash p-1 ring-1 ring-line">
        {PERIODS.map((p) => {
          const on = value.period === p.id;
          return (
            <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => set("period", p.id as Period)} className={cn("min-h-10 shrink-0 cursor-pointer rounded-full px-3.5 text-sm font-medium transition-all", on ? "bg-ink text-on-ink shadow-sm" : "text-muted hover:text-ink")}>
              {p.label}
            </button>
          );
        })}
      </div>

      {value.period === "custom" && (
        <div className="grid grid-cols-2 gap-3 sm:max-w-md">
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

      <div className={cn("grid gap-3", campaigns ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3")}>
        {campaigns && <FilterSelect label="Campaign" icon={<Megaphone className="size-4" />} value={value.campaign} onChange={(v) => set("campaign", v)} options={campaigns} allLabel="All campaigns" />}
        <FilterSelect label="Platform" icon={<Share2 className="size-4" />} value={value.platform} onChange={(v) => set("platform", v as DashboardFilters["platform"])} options={options("platforms")} allLabel="All platforms" />
        <FilterSelect label="Agreement status" icon={<ListFilter className="size-4" />} value={value.agreementStatus} onChange={(v) => set("agreementStatus", v)} options={AGREEMENT_STATUSES.map((s) => ({ value: s, label: humanize(s) }))} allLabel="Any status" />
        <FilterSelect label="Deal type" icon={<Handshake className="size-4" />} value={value.compensation} onChange={(v) => set("compensation", v)} options={options("campaignCompensationTypes")} allLabel="Paid or barter" />
      </div>
    </FilterPanel>
  );
}
