"use client";

import Link from "next/link";
import { useState } from "react";
import { Inbox } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { MessageButton } from "@/components/app/common";
import { Avatar, Button, Card, ConfirmModal, Empty, PageHeader, Pagination, QueryState, StatusBadge, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, formatMoney, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Application, Invitation, Paged } from "@/lib/types";

export default function ApplicationsPage() {
  const [tab, setTab] = useState<"applications" | "invitations">("applications");
  const pending = useApi<Paged<Invitation>>("/campaigns/invitations/mine", { status: "PENDING", limit: 1 });
  return (
    <RoleGate role="CREATOR">
      <PageHeader title="Applications" subtitle="Campaigns you applied to and brands that invited you." />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: "applications", label: "My applications" }, { id: "invitations", label: "Invitations", count: pending.data?.pagination.total }]} />
      {tab === "applications" ? <Applications /> : <Invitations />}
    </RoleGate>
  );
}

function Applications() {
  const [page, setPage] = useState(1);
  const [withdraw, setWithdraw] = useState<Application | null>(null);
  const query = useApi<Paged<Application>>("/campaigns/applications/mine", { page, limit: 10 }, { keep: true });
  const act = useAction((id: string) => api(`/campaigns/applications/${id}`, { method: "DELETE" }), { invalidate: ["/campaigns"], success: "Application withdrawn", onSuccess: () => setWithdraw(null) });
  return (
    <>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="You haven't applied yet" icon={<Inbox className="size-5" />} action={<Link href="/campaigns" className="btn-primary">Find campaigns</Link>} />}>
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
  const query = useApi<Paged<Invitation>>("/campaigns/invitations/mine", { page, limit: 10 }, { keep: true });
  const respond = useAction((v: { id: string; decision: "ACCEPT" | "DECLINE" }) => api(`/campaigns/invitations/${v.id}/respond`, { method: "POST", body: { decision: v.decision } }), {
    invalidate: ["/campaigns", "/agreements"],
    success: "Response sent",
  });
  return (
    <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No invitations yet" text="Brands can invite you once your profile is complete." icon={<Inbox className="size-5" />} />}>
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
  );
}
