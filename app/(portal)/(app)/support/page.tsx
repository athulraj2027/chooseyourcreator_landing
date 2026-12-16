"use client";

import Link from "next/link";
import { useState } from "react";
import { LifeBuoy } from "lucide-react";
import { Empty, LinkButton, PageHeader, Pagination, QueryState, SelectField, StatusBadge } from "@/components/ui";
import { formatDate, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { Paged, Ticket } from "@/lib/types";

export default function SupportPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const query = useApi<Paged<Ticket>>("/tickets/mine", { status, page, limit: 15 }, { keep: true });
  return (
    <>
      <PageHeader title="Support" subtitle="Talk to our team about payments, agreements or your account." actions={<LinkButton href="/support/new" variant="primary">New ticket</LinkButton>} />
      <div className="mb-4 max-w-xs">
        <SelectField value={status} placeholder="All statuses" onChange={(e) => { setStatus(e.target.value); setPage(1); }} options={["OPEN", "IN_PROGRESS", "AWAITING_USER", "RESOLVED", "CLOSED"].map((s) => ({ value: s, label: humanize(s) }))} />
      </div>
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
