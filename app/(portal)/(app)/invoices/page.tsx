"use client";

import Link from "next/link";
import { useState } from "react";
import { ReceiptText } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { DataView, ViewBar, useViewMode, type Column } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { Empty, PageHeader, Pagination, QueryState, StatusBadge } from "@/components/ui";
import { cn, formatDate, formatPaise, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { Invoice, Paged, PaymentOrderRow } from "@/lib/types";

const TABS = [
  { id: "campaigns", label: "Campaign payments" },
  { id: "plans", label: "Plan invoices" },
] as const;

type Row = { id: string; href: string; title: string; reference: string; date: string; amountPaise: number; currency: string; status: string };

const SOURCES = {
  campaigns: {
    path: "/finance/orders/mine",
    statuses: ["PENDING", "PAID", "FAILED", "EXPIRED", "REFUNDED", "PARTIALLY_REFUNDED"],
    sorts: [{ value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }, { value: "amount_desc", label: "Highest amount" }, { value: "amount_asc", label: "Lowest amount" }],
    row: (o: PaymentOrderRow): Row => ({ id: o.id, href: `/invoices/payment/${o.orderId}`, title: o.agreement.campaignTitle, reference: o.agreement.agreementNumber, date: o.paidAt ?? o.createdAt, amountPaise: o.amountPaise, currency: o.currency, status: o.status }),
  },
  plans: {
    path: "/subscriptions/me/invoices",
    statuses: ["OPEN", "AWAITING_PAYMENT", "PAID", "FAILED", "VOID", "EXPIRED", "CANCELLED", "REFUNDED"],
    sorts: [{ value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }, { value: "amount_desc", label: "Highest amount" }],
    row: (i: Invoice): Row => ({ id: i.id, href: `/invoices/plan/${i.id}`, title: i.billTitle ?? i.targetPlan?.name ?? "Plan invoice", reference: i.invoiceNumber, date: i.paidAt ?? i.createdAt, amountPaise: i.totalAmountPaise, currency: i.currency, status: i.status }),
  },
};

const columns: Column<Row>[] = [
  { key: "title", header: "For", className: "min-w-44", cell: (r) => <Link href={r.href} className="font-medium underline">{r.title}</Link> },
  { key: "ref", header: "Number", cell: (r) => <span className="whitespace-nowrap text-muted">{r.reference}</span> },
  { key: "date", header: "Date", cell: (r) => <span className="whitespace-nowrap text-muted">{formatDate(r.date)}</span> },
  { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
  { key: "amount", header: "Amount", align: "right", cell: (r) => <span className="whitespace-nowrap font-medium">{formatPaise(r.amountPaise, r.currency)}</span> },
];

export default function InvoicesPage() {
  const [tab, setTab] = useState<keyof typeof SOURCES>("campaigns");
  return (
    <RoleGate role="BRAND">
      <PageHeader title="Invoices" subtitle="Everything you've paid, with a receipt for each." />
      <div role="group" aria-label="Invoice type" className="mb-4 flex w-fit max-w-full gap-1 rounded-xl border border-line bg-surface p-1 text-sm">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className={cn("min-h-10 cursor-pointer rounded-lg px-5 py-2 font-medium", tab === t.id ? "bg-ink text-on-ink" : "text-muted")}>
            {t.label}
          </button>
        ))}
      </div>
      <List key={tab} tab={tab} />
    </RoleGate>
  );
}

function List({ tab }: { tab: keyof typeof SOURCES }) {
  const source = SOURCES[tab];
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [view, setView] = useViewMode("invoices", "grid");
  const query = useApi<Paged<PaymentOrderRow | Invoice>>(source.path, { status, sort, page, limit: 12 }, { keep: true });

  return (
    <>
      <FilterPanel active={(status ? 1 : 0) + (sort !== "newest" ? 1 : 0)} onClear={() => { setStatus(""); setSort("newest"); setPage(1); }}>
        <div className="grid gap-3 sm:max-w-xl sm:grid-cols-2">
          <FilterSelect label="Status" value={status} allLabel="All statuses" options={source.statuses.map((s) => ({ value: s, label: humanize(s) }))} onChange={(v) => { setStatus(v); setPage(1); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={source.sorts} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title={status ? "Nothing with this status" : "No invoices yet"} icon={<ReceiptText className="size-5" />} />}>
        {(d) => {
          const rows = d.items.map((item) => (source.row as (x: typeof item) => Row)(item));
          return (
            <>
              <ViewBar mode={view} onMode={setView}>{d.pagination.total} invoice{d.pagination.total === 1 ? "" : "s"}</ViewBar>
              <DataView
                items={rows}
                mode={view}
                getKey={(r) => r.id}
                rowHref={(r) => r.href}
                columns={columns}
                renderCard={(r) => (
                  <Link href={r.href} className="card flex flex-col gap-2 p-5 text-sm hover:bg-wash">
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-base font-medium">{formatPaise(r.amountPaise, r.currency)}</span>
                      <StatusBadge status={r.status} />
                    </span>
                    <span className="break-words font-medium">{r.title}</span>
                    <span className="text-xs text-muted">{r.reference} · {formatDate(r.date)}</span>
                  </Link>
                )}
              />
              <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
            </>
          );
        }}
      </QueryState>
    </>
  );
}
