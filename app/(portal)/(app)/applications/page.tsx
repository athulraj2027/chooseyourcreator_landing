"use client";

import Link from "next/link";
import { useState } from "react";
import { useTab } from "@/lib/tabs";
import { Inbox } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { MessageButton } from "@/components/app/common";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { Avatar, Button, Card, ConfirmModal, Empty, PageHeader, Pagination, QueryState, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, formatMoney, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Application, Invitation, Paged } from "@/lib/types";

const APPLICATION_STATUSES = ["APPLIED", "SHORTLISTED", "APPROVED", "REJECTED", "WITHDRAWN"];
const PARTICIPATION_SORTS = [{ value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }, { value: "rate_desc", label: "Rate: high to low" }, { value: "rate_asc", label: "Rate: low to high" }];
const INVITATION_STATUSES = ["PENDING", "ACCEPTED", "DECLINED", "EXPIRED", "CANCELLED"];

export default function ApplicationsPage() {
  const tab = useTab(["applications", "invitations"] as const, "applications");
  return (
    <RoleGate role="CREATOR">
      <PageHeader title={tab === "applications" ? "My applications" : "Invitations"} subtitle={tab === "applications" ? "Campaigns you applied to." : "Brands that invited you to a campaign."} />
      {tab === "applications" ? <Applications /> : <Invitations />}
    </RoleGate>
  );
}

function Applications() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [withdraw, setWithdraw] = useState<Application | null>(null);
  const query = useApi<Paged<Application>>("/campaigns/applications/mine", { status, sort, page, limit: 10 }, { keep: true });
  const act = useAction((id: string) => api(`/campaigns/applications/${id}`, { method: "DELETE" }), { invalidate: ["/campaigns"], success: "Application withdrawn", onSuccess: () => setWithdraw(null) });
  return (
    <>
      <FilterPanel active={(status ? 1 : 0) + (sort !== "newest" ? 1 : 0)} onClear={() => { setStatus(""); setSort("newest"); setPage(1); }}>
        <div className="grid gap-3 sm:grid-cols-2 sm:max-w-xl">
          <FilterSelect label="Status" value={status} allLabel="All statuses" options={APPLICATION_STATUSES.map((v) => ({ value: v, label: humanize(v) }))} onChange={(v) => { setStatus(v); setPage(1); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={PARTICIPATION_SORTS} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title={status ? "No applications with this status" : "You haven't applied yet"} icon={<Inbox className="size-5" />} action={<Link href="/campaigns" className="btn-primary">Find campaigns</Link>} />}>
        {(d) => (
          <>
            <div className="space-y-3">
              {d.items.map((a) => (
                <Card key={a.id} className="space-y-3 !p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Avatar name={a.campaign?.brand?.companyName ?? "?"} src={a.campaign?.brand?.logoUrl ?? null} size={40} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/campaigns/${a.campaignId}`} className="font-medium underline">{a.campaign?.title}</Link>
                      <p className="text-xs text-muted">{a.campaign?.brand?.companyName} · {humanize(a.targetPlatform)} · asked {formatMoney(a.proposedRate, a.currency)} · {formatDate(a.createdAt)}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  {a.reviewNote && <p className="rounded-lg bg-wash p-3 text-sm"><span className="text-xs text-muted">Brand's note: </span>{a.reviewNote}</p>}
                  <div className="flex flex-wrap gap-2">
                    {["APPLIED", "SHORTLISTED", "APPROVED"].includes(a.status) && <MessageButton applicationId={a.id} />}
                    {a.status === "APPROVED" && <Link href="/agreements" className="btn-primary !px-3 !py-1.5 !text-xs">View agreement</Link>}
                    {["APPLIED", "SHORTLISTED"].includes(a.status) && <Button size="sm" variant="danger" onClick={() => setWithdraw(a)}>Withdraw</Button>}
                  </div>
                </Card>
              ))}
            </div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      <ConfirmModal open={!!withdraw} onClose={() => setWithdraw(null)} danger title="Withdraw application?" text="The brand won't see it any more. You can apply again while the campaign is open." confirmLabel="Withdraw" loading={act.isPending} onConfirm={() => withdraw && act.mutate(withdraw.id)} />
    </>
  );
}

function Invitations() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const query = useApi<Paged<Invitation>>("/campaigns/invitations/mine", { status, sort, page, limit: 10 }, { keep: true });
  const respond = useAction((v: { id: string; decision: "ACCEPT" | "DECLINE" }) => api(`/campaigns/invitations/${v.id}/respond`, { method: "POST", body: { decision: v.decision } }), {
    invalidate: ["/campaigns", "/agreements"],
    success: "Response sent",
  });
  return (
    <>
    <FilterPanel active={(status ? 1 : 0) + (sort !== "newest" ? 1 : 0)} onClear={() => { setStatus(""); setSort("newest"); setPage(1); }}>
      <div className="grid gap-3 sm:grid-cols-2 sm:max-w-xl">
        <FilterSelect label="Status" value={status} allLabel="All statuses" options={INVITATION_STATUSES.map((v) => ({ value: v, label: humanize(v) }))} onChange={(v) => { setStatus(v); setPage(1); }} />
        <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={PARTICIPATION_SORTS} onChange={(v) => { setSort(v); setPage(1); }} />
      </div>
    </FilterPanel>
    <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title={status ? "No invitations with this status" : "No invitations yet"} text={status ? "Try another status." : "Brands can invite you once your profile is complete."} icon={<Inbox className="size-5" />} />}>
      {(d) => (
        <>
          <div className="space-y-3">
            {d.items.map((i) => (
              <Card key={i.id} className="space-y-3 !p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar name={i.campaign?.brand?.companyName ?? "?"} src={i.campaign?.brand?.logoUrl ?? null} size={40} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/campaigns/${i.campaignId}`} className="font-medium underline">{i.campaign?.title}</Link>
                    <p className="text-xs text-muted">{i.campaign?.brand?.companyName} · {humanize(i.targetPlatform)} · offers {formatMoney(i.offeredRate, i.currency)}{i.expiresAt ? ` · expires ${formatDate(i.expiresAt)}` : ""}</p>
                  </div>
                  <StatusBadge status={i.status} />
                </div>
                {i.message && <p className="rounded-lg bg-wash p-3 text-sm">{i.message}</p>}
                <div className="flex flex-wrap gap-2">
                  {i.status === "PENDING" && (
                    <>
                      <Button size="sm" loading={respond.isPending} onClick={() => respond.mutate({ id: i.id, decision: "ACCEPT" })}>Accept</Button>
                      <Button size="sm" variant="danger" loading={respond.isPending} onClick={() => respond.mutate({ id: i.id, decision: "DECLINE" })}>Decline</Button>
                    </>
                  )}
                  {["PENDING", "ACCEPTED"].includes(i.status) && <MessageButton invitationId={i.id} />}
                  {i.status === "ACCEPTED" && <Link href="/agreements" className="btn-primary !px-3 !py-1.5 !text-xs">View agreement</Link>}
                </div>
              </Card>
            ))}
          </div>
          <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
        </>
      )}
    </QueryState>
    </>
  );
}
