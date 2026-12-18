"use client";

import Link from "next/link";
import { useState } from "react";
import { useTab } from "@/lib/tabs";
import { Inbox } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { MessageButton } from "@/components/app/common";
import { DataView, ViewBar, useViewMode } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import type { Column } from "@/components/app/dataview";
import { Avatar, Button, ConfirmButton, Card, ConfirmModal, Empty, PageHeader, Pagination, QueryState, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, formatMoney, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Application, Invitation, Paged } from "@/lib/types";

const APPLICATION_STATUSES = ["APPLIED", "SHORTLISTED", "APPROVED", "REJECTED", "WITHDRAWN"];
const PARTICIPATION_SORTS = [{ value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }, { value: "rate_desc", label: "Rate: high to low" }, { value: "rate_asc", label: "Rate: low to high" }];
const INVITATION_STATUSES = ["PENDING", "ACCEPTED", "DECLINED", "EXPIRED", "CANCELLED"];

const campaignCell = (c: Application["campaign"], campaignId: string) => (
  <div className="flex items-center gap-2.5">
    <Avatar name={c?.brand?.companyName ?? "?"} src={c?.brand?.logoUrl ?? null} size={32} />
    <div className="min-w-0">
      <Link href={`/campaigns/${campaignId}`} className="block max-w-64 truncate font-medium hover:underline">{c?.title}</Link>
      <p className="truncate text-xs text-muted">{c?.brand?.companyName}</p>
    </div>
  </div>
);

function applicationColumns(onWithdraw: (a: Application) => void): Column<Application>[] {
  return [
    { key: "campaign", header: "Campaign", className: "min-w-56", cell: (a) => campaignCell(a.campaign, a.campaignId) },
    { key: "status", header: "Status", cell: (a) => <StatusBadge status={a.status} /> },
    { key: "platform", header: "Platform", cell: (a) => humanize(a.targetPlatform) },
    { key: "rate", header: "Asked", align: "right", cell: (a) => <span className="whitespace-nowrap">{formatMoney(a.proposedRate, a.currency)}</span> },
    { key: "date", header: "Applied", cell: (a) => <span className="whitespace-nowrap text-muted">{formatDate(a.createdAt)}</span> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (a) => (
        <div className="flex justify-end gap-2">
          {["APPLIED", "SHORTLISTED", "APPROVED"].includes(a.status) && <MessageButton applicationId={a.id} />}
          {a.status === "APPROVED" && <Link href="/agreements" className="btn-primary !px-3 !py-1.5 !text-xs">View agreement</Link>}
          {["APPLIED", "SHORTLISTED"].includes(a.status) && <Button size="sm" variant="danger" onClick={() => onWithdraw(a)}>Withdraw</Button>}
        </div>
      ),
    },
  ];
}

function invitationColumns(respond: { isPending: boolean; mutate: (v: { id: string; decision: "ACCEPT" | "DECLINE" }) => void }): Column<Invitation>[] {
  return [
    { key: "campaign", header: "Campaign", className: "min-w-56", cell: (i) => campaignCell(i.campaign as Application["campaign"], i.campaignId) },
    { key: "status", header: "Status", cell: (i) => <StatusBadge status={i.status} /> },
    { key: "platform", header: "Platform", cell: (i) => humanize(i.targetPlatform) },
    { key: "rate", header: "Offered", align: "right", cell: (i) => <span className="whitespace-nowrap">{formatMoney(i.offeredRate, i.currency)}</span> },
    { key: "expires", header: "Expires", cell: (i) => <span className="whitespace-nowrap text-muted">{i.expiresAt ? formatDate(i.expiresAt) : "–"}</span> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (i) => (
        <div className="flex justify-end gap-2">
          {i.status === "PENDING" && (
            <>
              <ConfirmButton size="sm" loading={respond.isPending} onConfirm={() => respond.mutate({ id: i.id, decision: "ACCEPT" })} confirm={{ title: "Accept this invitation?", text: "An agreement is created for you and the brand to sign.", confirmLabel: "Accept", tone: "success" }}>Accept</ConfirmButton>
              <ConfirmButton size="sm" variant="danger" loading={respond.isPending} onConfirm={() => respond.mutate({ id: i.id, decision: "DECLINE" })} confirm={{ title: "Decline this invitation?", text: "The brand is told you said no. This can't be undone." }}>Decline</ConfirmButton>
            </>
          )}
          {["PENDING", "ACCEPTED"].includes(i.status) && <MessageButton invitationId={i.id} />}
          {i.status === "ACCEPTED" && <Link href="/agreements" className="btn-primary !px-3 !py-1.5 !text-xs">View agreement</Link>}
        </div>
      ),
    },
  ];
}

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
  const [view, setView] = useViewMode("applications", "table");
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
            <ViewBar mode={view} onMode={setView}>{d.pagination.total} application{d.pagination.total === 1 ? "" : "s"}</ViewBar>
            <DataView
              items={d.items}
              mode={view}
              getKey={(a) => a.id}
              gridClassName="grid gap-4 md:grid-cols-2"
              renderCard={(a) => (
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
              )}
              columns={applicationColumns((a) => setWithdraw(a))}
            />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      <ConfirmModal open={!!withdraw} onClose={() => setWithdraw(null)} danger title="Withdraw application?" text="The brand won't see it any more. You can apply again while the campaign is open." confirmLabel="Withdraw" loading={act.isPending} onConfirm={() => withdraw && act.mutate(withdraw.id)} />
    </>
  );
}

function Invitations() {
  const [view, setView] = useViewMode("invitations", "table");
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
          <ViewBar mode={view} onMode={setView}>{d.pagination.total} invitation{d.pagination.total === 1 ? "" : "s"}</ViewBar>
          <DataView
            items={d.items}
            mode={view}
            getKey={(i) => i.id}
            gridClassName="grid gap-4 md:grid-cols-2"
            renderCard={(i) => (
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
                      <ConfirmButton size="sm" loading={respond.isPending} onConfirm={() => respond.mutate({ id: i.id, decision: "ACCEPT" })} confirm={{ title: "Accept this invitation?", text: "An agreement is created for you and the brand to sign.", confirmLabel: "Accept", tone: "success" }}>Accept</ConfirmButton>
                      <ConfirmButton size="sm" variant="danger" loading={respond.isPending} onConfirm={() => respond.mutate({ id: i.id, decision: "DECLINE" })} confirm={{ title: "Decline this invitation?", text: "The brand is told you said no. This can't be undone." }}>Decline</ConfirmButton>
                    </>
                  )}
                  {["PENDING", "ACCEPTED"].includes(i.status) && <MessageButton invitationId={i.id} />}
                  {i.status === "ACCEPTED" && <Link href="/agreements" className="btn-primary !px-3 !py-1.5 !text-xs">View agreement</Link>}
                </div>
              </Card>
            )}
            columns={invitationColumns(respond)}
          />
          <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
        </>
      )}
    </QueryState>
    </>
  );
}
