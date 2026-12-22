"use client";

import Link from "next/link";
import { useState } from "react";
import { Briefcase, CalendarClock, ExternalLink, Search } from "lucide-react";
import { DataView, ViewBar, useViewMode, type Column } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { Avatar, Empty, Input, Pagination, QueryState, StatusBadge } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { cn, formatDate, formatMoney, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { Agreement, Paged } from "@/lib/types";

export type WorkStage = { value: string; label: string };

/** Every stage a brand or creator can filter works by. A value may be a comma list: the API takes several statuses. */
export const WORK_STAGES: WorkStage[] = [
  { value: "ACTIVE", label: "In progress" },
  { value: "PENDING_PAYMENT", label: "Waiting for payment" },
  { value: "DISPUTED", label: "In dispute" },
  { value: "COMPLETED", label: "Completed" },
];

/** Whole days until the work ends: negative once it is late. */
function daysLeft(endDate: string) {
  return Math.ceil((new Date(endDate).getTime() - Date.now()) / 86_400_000);
}

function endsText(a: Agreement) {
  if (a.status === "COMPLETED") return `Finished ${formatDate(a.completedAt)}`;
  const d = daysLeft(a.endDate);
  if (d < 0) return `${-d} day${d === -1 ? "" : "s"} overdue`;
  if (d === 0) return "Ends today";
  return `${d} day${d === 1 ? "" : "s"} left`;
}

function Progress({ a }: { a: Agreement }) {
  const pct = a.deliverablesTotal ? Math.round((a.deliverablesApproved / a.deliverablesTotal) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-muted">{a.deliverablesApproved} of {a.deliverablesTotal} deliverables approved</span>
        <span className="font-semibold">{pct}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-wash ring-1 ring-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Work progress">
        <div className="h-full rounded-full bg-pop transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function WorkCard({ a, as }: { a: Agreement; as: "CREATOR" | "BRAND" }) {
  const other = as === "BRAND" ? a.creator.displayName : a.brand.companyName;
  const img = as === "BRAND" ? a.creator.avatarUrl : a.brand.logoUrl;
  const late = a.status === "ACTIVE" && daysLeft(a.endDate) < 0;
  return (
    <div className="card lift flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={other} src={img} size={40} />
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{a.campaignTitle}</h3>
            <p className="truncate text-xs text-muted">{as === "BRAND" ? "Creator" : "Brand"}: {other}</p>
          </div>
        </div>
        <StatusBadge status={a.status} />
      </div>
      <Progress a={a} />
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <div><dt className="text-muted">Platform</dt><dd className="font-medium">{humanize(a.targetPlatform)}</dd></div>
        <div><dt className="text-muted">Payment</dt><dd className="font-medium">{a.compensationType === "BARTER" ? "Barter" : formatMoney(a.agreedAmount, a.currency)}</dd></div>
        <div><dt className="text-muted">Started</dt><dd className="font-medium">{formatDate(a.startDate)}</dd></div>
        <div><dt className="text-muted">Due</dt><dd className={cn("flex items-center gap-1 font-medium", late && "text-accent")}><CalendarClock className="size-3.5" />{formatDate(a.endDate)} · {endsText(a)}</dd></div>
      </dl>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        <Link href={`/agreements/${a.id}`} className="btn-primary min-h-10 flex-1 sm:flex-none">Open work</Link>
        <Link href={`/campaigns/${a.campaignId}`} className="btn-ghost min-h-10 flex-1 sm:flex-none"><ExternalLink className="size-4" />Campaign</Link>
        <span className="ml-auto hidden text-xs text-muted sm:block">{a.agreementNumber}</span>
      </div>
    </div>
  );
}

function workColumns(as: "CREATOR" | "BRAND"): Column<Agreement>[] {
  return [
    {
      key: "work",
      header: "Work",
      className: "min-w-56",
      cell: (a) => {
        const other = as === "BRAND" ? a.creator.displayName : a.brand.companyName;
        const img = as === "BRAND" ? a.creator.avatarUrl : a.brand.logoUrl;
        return (
          <div className="flex items-center gap-2.5">
            <Avatar name={other} src={img} size={32} />
            <div className="min-w-0">
              <Link href={`/agreements/${a.id}`} className="block max-w-64 truncate font-medium hover:underline">{a.campaignTitle}</Link>
              <p className="truncate text-xs text-muted">{other} · {a.agreementNumber}</p>
            </div>
          </div>
        );
      },
    },
    { key: "status", header: "Status", cell: (a) => <StatusBadge status={a.status} /> },
    { key: "progress", header: "Progress", className: "min-w-44", cell: (a) => <Progress a={a} /> },
    { key: "amount", header: "Payment", align: "right", cell: (a) => <span className="whitespace-nowrap">{a.compensationType === "BARTER" ? "Barter" : formatMoney(a.agreedAmount, a.currency)}</span> },
    { key: "due", header: "Due", cell: (a) => <span className="whitespace-nowrap text-muted">{formatDate(a.endDate)} · {endsText(a)}</span> },
  ];
}

/**
 * A filterable list of the user's agreements. `stages` are the choices of the Stage filter, the first one is the default;
 * with a single stage the filter is hidden. `emptyTitle` / `emptyText` describe the default stage being empty.
 */
export function WorkList({ stages = WORK_STAGES, storageKey = "works", emptyTitle, emptyText }: { stages?: WorkStage[]; storageKey?: string; emptyTitle?: string; emptyText?: string }) {
  const { role } = useAuth();
  const as = role === "BRAND" ? "BRAND" : "CREATOR";
  const first = stages[0]!.value;
  const [view, setView] = useViewMode(storageKey, "grid");
  const [status, setStatus] = useState(first);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("end_date_asc");
  const [page, setPage] = useState(1);
  const query = useApi<Paged<Agreement>>("/agreements/mine", { status, sort, q: q.trim(), page, limit: 12 }, { keep: true });
  return (
    <>
      <FilterPanel
        active={(status !== first ? 1 : 0) + (sort !== "end_date_asc" ? 1 : 0)}
        onClear={() => { setStatus(first); setSort("end_date_asc"); setPage(1); }}
        lead={
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input className="!min-h-11 !pl-9 !text-base sm:!text-sm" placeholder="Search by campaign or number" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
        }
      >
        <div className={cn("grid gap-3 sm:max-w-xl", stages.length > 1 && "sm:grid-cols-2")}>
          {stages.length > 1 && <FilterSelect label="Stage" value={status} highlight={status !== first} options={stages} onChange={(v) => { setStatus(v || first); setPage(1); }} />}
          <FilterSelect label="Sort" value={sort} highlight={sort !== "end_date_asc"} options={[{ value: "end_date_asc", label: "Ending soonest" }, { value: "newest", label: "Newest" }, { value: "amount_desc", label: "Highest amount" }]} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={<Empty title={status === first ? (emptyTitle ?? "No active work yet") : "Nothing here"} text={status === first ? (emptyText ?? (as === "BRAND" ? "Once a creator and you have both signed and the escrow is funded, the work shows up here." : "Once you and the brand have both signed (and the brand has paid), the work shows up here.")) : "Nothing at this stage right now."} icon={<Briefcase className="size-5" />} />}
      >
        {(d) => (
          <>
            <ViewBar mode={view} onMode={setView}>{d.pagination.total} work{d.pagination.total === 1 ? "" : "s"}</ViewBar>
            <DataView items={d.items} mode={view} getKey={(a) => a.id} renderCard={(a) => <WorkCard a={a} as={as} />} columns={workColumns(as)} rowHref={(a) => `/agreements/${a.id}`} />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
