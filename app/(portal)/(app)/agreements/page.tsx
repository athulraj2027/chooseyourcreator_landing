"use client";

import { useState } from "react";
import { FileSignature, Search } from "lucide-react";
import { agreementColumns } from "@/components/app/columns";
import { AgreementCard } from "@/components/app/common";
import { DataView, ViewBar, useViewMode } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { Empty, Input, LinkButton, PageHeader, Pagination, QueryState } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { Agreement, Paged } from "@/lib/types";

const STATUSES = ["DRAFT", "PENDING_SIGNATURES", "PENDING_PAYMENT", "ACTIVE", "COMPLETED", "DISPUTED", "CANCELLED", "TERMINATED", "EXPIRED", "REFUNDED"];

export default function AgreementsPage() {
  const { role } = useAuth();
  const as = role === "BRAND" ? "BRAND" : "CREATOR";
  const [view, setView] = useViewMode("agreements", "table");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const query = useApi<Paged<Agreement>>("/agreements/mine", { status, sort, q: q.trim(), page, limit: 10 }, { keep: true });
  return (
    <>
      <PageHeader title="Agreements" subtitle="Signed terms, deliverables and payments for every collaboration." actions={<LinkButton href="/agreements/templates" variant="ghost">Templates</LinkButton>} />
      <FilterPanel
        active={(status ? 1 : 0) + (sort !== "newest" ? 1 : 0)}
        onClear={() => { setStatus(""); setSort("newest"); setPage(1); }}
        lead={
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input className="!min-h-11 !pl-9 !text-base sm:!text-sm" placeholder="Search by campaign or number" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
        }
      >
        <div className="grid gap-3 sm:max-w-xl sm:grid-cols-2">
          <FilterSelect label="Status" value={status} allLabel="All statuses" options={STATUSES.map((s) => ({ value: s, label: humanize(s) }))} onChange={(v) => { setStatus(v); setPage(1); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={[{ value: "newest", label: "Newest" }, { value: "end_date_asc", label: "Ending soonest" }, { value: "amount_desc", label: "Highest amount" }]} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No agreements" text={role === "BRAND" ? "Approve an applicant to create one." : "Agreements appear when a brand approves your application or you accept an invite."} icon={<FileSignature className="size-5" />} />}>
        {(d) => (
          <>
            <ViewBar mode={view} onMode={setView}>{d.pagination.total} agreement{d.pagination.total === 1 ? "" : "s"}</ViewBar>
            <DataView items={d.items} mode={view} getKey={(a) => a.id} renderCard={(a) => <AgreementCard agreement={a} as={as} />} columns={agreementColumns(as)} rowHref={(a) => `/agreements/${a.id}`} />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
