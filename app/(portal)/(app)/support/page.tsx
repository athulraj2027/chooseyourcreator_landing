"use client";

import Link from "next/link";
import { useState } from "react";
import { LifeBuoy } from "lucide-react";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { Empty, LinkButton, PageHeader, Pagination, QueryState, StatusBadge } from "@/components/ui";
import { formatDate, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { Paged, Ticket } from "@/lib/types";

export default function SupportPage() {
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("recent_activity");
  const [page, setPage] = useState(1);
  const query = useApi<Paged<Ticket>>("/tickets/mine", { status, sort, page, limit: 15 }, { keep: true });
  return (
    <>
      <PageHeader title="Support" subtitle="Talk to our team about payments, agreements or your account." actions={<LinkButton href="/support/new" variant="primary">New ticket</LinkButton>} />
      <FilterPanel active={(status ? 1 : 0) + (sort !== "recent_activity" ? 1 : 0)} onClear={() => { setStatus(""); setSort("recent_activity"); setPage(1); }}>
        <div className="grid gap-3 sm:max-w-xl sm:grid-cols-2">
          <FilterSelect label="Status" value={status} allLabel="All statuses" options={["OPEN", "IN_PROGRESS", "AWAITING_USER", "RESOLVED", "CLOSED"].map((s) => ({ value: s, label: humanize(s) }))} onChange={(v) => { setStatus(v); setPage(1); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "recent_activity"} options={[{ value: "recent_activity", label: "Recent activity" }, { value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }]} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No tickets" text="If something's wrong, open a ticket and we'll help." icon={<LifeBuoy className="size-5" />} action={<LinkButton href="/support/new" variant="primary">New ticket</LinkButton>} />}>
        {(d) => (
          <>
            <div className="space-y-2.5">
              {d.items.map((t) => (
                <Link key={t.id} href={`/support/${t.id}`} className="card lift flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{t.subject}</p><p className="text-xs text-muted">{t.ticketNumber} · {humanize(t.category)} · updated {formatDate(t.lastActivityAt)}</p></div>
                  <StatusBadge status={t.status} />
                </Link>
              ))}
            </div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
