"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LifeBuoy } from "lucide-react";
import { ticketColumns } from "@/components/app/columns";
import { DataView, ViewBar, useViewMode } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { NewTicketModal } from "@/components/app/NewTicketModal";
import { Button, Empty, PageHeader, Pagination, QueryState, StatusBadge } from "@/components/ui";
import { formatDate, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { Paged, Ticket } from "@/lib/types";

export default function SupportPage() {
  const router = useRouter();
  const linkedAgreement = useSearchParams().get("agreementId") ?? undefined;
  // "Get help" on an agreement lands here with ?agreementId= and opens the form already linked to it.
  const [creating, setCreating] = useState(!!linkedAgreement);
  const closeForm = () => { setCreating(false); if (linkedAgreement) router.replace("/support"); };
  const [view, setView] = useViewMode("support", "table");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("recent_activity");
  const [page, setPage] = useState(1);
  const query = useApi<Paged<Ticket>>("/tickets/mine", { status, sort, page, limit: 15 }, { keep: true });
  return (
    <>
      <PageHeader title="Support" subtitle="Talk to our team about payments, agreements or your account." actions={<Button onClick={() => setCreating(true)}>New ticket</Button>} />
      <FilterPanel active={(status ? 1 : 0) + (sort !== "recent_activity" ? 1 : 0)} onClear={() => { setStatus(""); setSort("recent_activity"); setPage(1); }}>
        <div className="grid gap-3 sm:max-w-xl sm:grid-cols-2">
          <FilterSelect label="Status" value={status} allLabel="All statuses" options={["OPEN", "IN_PROGRESS", "AWAITING_USER", "RESOLVED", "CLOSED"].map((s) => ({ value: s, label: humanize(s) }))} onChange={(v) => { setStatus(v); setPage(1); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "recent_activity"} options={[{ value: "recent_activity", label: "Recent activity" }, { value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }]} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No tickets" text="If something's wrong, open a ticket and we'll help." icon={<LifeBuoy className="size-5" />} action={<Button onClick={() => setCreating(true)}>New ticket</Button>} />}>
        {(d) => (
          <>
            <ViewBar mode={view} onMode={setView}>{d.pagination.total} ticket{d.pagination.total === 1 ? "" : "s"}</ViewBar>
            <DataView
              items={d.items}
              mode={view}
              getKey={(t) => t.id}
              renderCard={(t) => (
                <Link href={`/support/${t.id}`} className="card lift flex flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="line-clamp-2 min-w-0 font-medium">{t.subject}</h3>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="mt-auto text-xs text-muted">{t.ticketNumber} · {humanize(t.category)} · updated {formatDate(t.lastActivityAt)}</p>
                </Link>
              )}
              columns={ticketColumns()}
              rowHref={(t) => `/support/${t.id}`}
            />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      {creating && <NewTicketModal agreementId={linkedAgreement} onClose={closeForm} />}
    </>
  );
}
