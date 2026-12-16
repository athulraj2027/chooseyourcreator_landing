"use client";

import { useState } from "react";
import { FileSignature } from "lucide-react";
import { AgreementRow } from "@/components/app/common";
import { Empty, Input, PageHeader, Pagination, QueryState, SelectField } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { Agreement, Paged } from "@/lib/types";

const STATUSES = ["PENDING_SIGNATURES", "PENDING_PAYMENT", "ACTIVE", "COMPLETED", "DISPUTED", "CANCELLED", "TERMINATED", "EXPIRED", "REFUNDED"];

export default function AgreementsPage() {
  const { role } = useAuth();
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const query = useApi<Paged<Agreement>>("/agreements/mine", { status, q: q.trim(), page, limit: 10 }, { keep: true });
  return (
    <>
      <PageHeader title="Agreements" subtitle="Signed terms, deliverables and payments for every collaboration." />
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_14rem]">
        <Input placeholder="Search by campaign or number" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <SelectField value={status} placeholder="All statuses" options={STATUSES.map((s) => ({ value: s, label: humanize(s) }))} onChange={(e) => { setStatus(e.target.value); setPage(1); }} />
      </div>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No agreements" text={role === "BRAND" ? "Approve an applicant to create one." : "Agreements appear when a brand approves your application or you accept an invite."} icon={<FileSignature className="size-5" />} />}>
        {(d) => (
          <>
            <div className="space-y-2.5">{d.items.map((a) => <AgreementRow key={a.id} agreement={a} as={role === "BRAND" ? "BRAND" : "CREATOR"} />)}</div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
