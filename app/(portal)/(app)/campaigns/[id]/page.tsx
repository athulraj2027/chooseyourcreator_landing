"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AgreementRow, MessageButton } from "@/components/app/common";
import { Avatar, Badge, Button, Card, ConfirmModal, DefinitionList, Empty, ErrorBox, Loading, Modal, PageHeader, Pagination, QueryState, SectionTitle, SelectField, StatusBadge, Tabs, Tags, TextAreaField, TextField } from "@/components/ui";
import { api, ApiError, fieldErrors, newIdempotencyKey } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { compact, dateInputToIso, formatBudget, formatDate, formatMoney, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Agreement, Application, Campaign, Invitation, Paged } from "@/lib/types";

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { role, brand } = useAuth();
  const query = useApi<{ campaign: Campaign }>(`/campaigns/${id}`);
  return (
    <QueryState query={query}>
      {({ campaign }) => (role === "BRAND" && campaign.brand?.id === brand?.id ? <Owner campaign={campaign} /> : <CreatorView campaign={campaign} />)}
    </QueryState>
  );
}

function Requirements({ c }: { c: Campaign }) {
  return (
    <DefinitionList
      items={[
        ["Followers", c.minFollowers || c.maxFollowers ? `${compact(c.minFollowers ?? 0)} – ${c.maxFollowers ? compact(c.maxFollowers) : "no limit"}` : "Any"],
        ["Avg. views", c.minAvgViews ? `${compact(c.minAvgViews)}+` : "Any"],
        ["Engagement", c.minEngagementRate ? `${c.minEngagementRate}%+` : "Any"],
        ["Countries", c.requiredCountries.join(", ") || "Anywhere"],
        ["Languages", c.requiredLanguages.join(", ") || "Any"],
        ["Verified social account", c.requireVerifiedSocial ? "Required" : "Not required"],
        ["Requirements are", c.strictRequirements ? "Strict — only matching creators can apply" : "Guidelines"],
        ["Niches", <Tags key="n" values={c.requiredNiches} />],
      ]}
    />
  );
}

function Quotas({ c }: { c: Campaign }) {
  return (
    <div className="space-y-3">
      {c.platformQuotas?.map((q) => (
        <div key={q.id} className="rounded-xl border border-line p-4">
          <div className="flex items-center justify-between">
            <p className="font-medium">{humanize(q.platform)}</p>
            <span className="text-xs text-muted">{q.creatorsAccepted}/{q.creatorsNeeded} creators</span>
          </div>
          {q.budgetMin != null && <p className="text-sm text-muted">{formatBudget(q.budgetMin, q.budgetMax ?? q.budgetMin, c.currency)} per creator</p>}
          <ul className="mt-2 space-y-1 text-sm">
            {q.deliverables.map((d) => (
              <li key={d.id}>
                <span className="font-medium">{d.quantity}× {d.title}</span> <span className="text-muted">({d.format}){d.instructions ? ` — ${d.instructions}` : ""}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Overview({ c }: { c: Campaign }) {
  return (
    <div className="space-y-6">
      <Card>
        <p className="whitespace-pre-wrap text-sm leading-6">{c.description}</p>
      </Card>
      <Card className="space-y-3"><SectionTitle>Deliverables</SectionTitle><Quotas c={c} /></Card>
      <Card className="space-y-3"><SectionTitle>Requirements</SectionTitle><Requirements c={c} /></Card>
    </div>
  );
}

function Summary({ c }: { c: Campaign }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
      <StatusBadge status={c.status} />
      <Badge>{c.visibility === "PUBLIC" ? "Public" : "Private"}</Badge>
      <span className="font-medium text-ink">{c.compensationType === "BARTER" ? "Barter" : formatBudget(c.budgetMinPerCreator, c.budgetMaxPerCreator, c.currency)} / creator</span>
      <span>{formatDate(c.startDate)} → {formatDate(c.endDate)}</span>
      {c.applicationDeadline && <span>Applications close {formatDate(c.applicationDeadline)}</span>}
    </div>
  );
}

// ---- creator ------------------------------------------------------------------------------

function CreatorView({ campaign: c }: { campaign: Campaign }) {
  const { creator } = useAuth();
  const [applying, setApplying] = useState(false);
  const mine = useApi<Paged<Application>>("/campaigns/applications/mine", { limit: 50 });
  const existing = mine.data?.items.find((a) => a.campaignId === c.id && a.status !== "WITHDRAWN" && a.status !== "REJECTED");
  const canApply = c.status === "OPEN" && !existing;

  return (
    <>
      <PageHeader
        title={c.title}
        subtitle={c.brand && <Link href={`/brands/${c.brand.handle}`} className="inline-flex items-center gap-2 underline"><Avatar name={c.brand.companyName} src={c.brand.logoUrl} size={20} />{c.brand.companyName}</Link>}
        actions={existing ? <><StatusBadge status={existing.status} /><MessageButton applicationId={existing.id} /></> : canApply ? <Button onClick={() => setApplying(true)}>Apply</Button> : null}
      />
      <Summary c={c} />
      <Overview c={c} />
      {creator && <ApplyModal campaign={c} open={applying} onClose={() => setApplying(false)} platforms={creator.platforms} />}
    </>
  );
}

function ApplyModal({ campaign: c, open, onClose, platforms }: { campaign: Campaign; open: boolean; onClose: () => void; platforms: string[] }) {
  const quotaPlatforms = c.platformQuotas?.map((q) => q.platform) ?? [];
  const choices = quotaPlatforms.filter((p) => platforms.includes(p));
  const [platform, setPlatform] = useState<string>(choices[0] ?? quotaPlatforms[0] ?? "");
  const [rate, setRate] = useState(String(c.budgetMinPerCreator));
  const [pitch, setPitch] = useState("");
  const apply = useAction(
    () => api(`/campaigns/${c.id}/applications`, { method: "POST", body: { targetPlatform: platform, proposedRate: Number(rate), pitch: pitch.trim() }, idempotencyKey: newIdempotencyKey() }),
    { invalidate: ["/campaigns"], success: "Application sent", onSuccess: onClose, silent: true },
  );
  const fields = fieldErrors(apply.error);
  return (
    <Modal open={open} onClose={onClose} title="Apply to this campaign" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={apply.isPending} onClick={() => apply.mutate(undefined)}>Send application</Button></>}>
      <div className="space-y-4">
        <SelectField label="Platform" value={platform} onChange={(e) => setPlatform(e.target.value)} options={quotaPlatforms.map((p) => ({ value: p, label: humanize(p) }))} error={fields.targetPlatform} hint={choices.length === 0 ? "None of your platforms are in this campaign's list." : undefined} />
        <TextField label={`Your rate (${c.currency})`} type="number" min={0} value={rate} onChange={(e) => setRate(e.target.value)} error={fields.proposedRate} hint={`Brand's range: ${formatBudget(c.budgetMinPerCreator, c.budgetMaxPerCreator, c.currency)}`} />
        <TextAreaField label="Pitch" rows={5} value={pitch} onChange={(e) => setPitch(e.target.value)} error={fields.pitch} hint="Why you're a good fit. At least 10 characters." />
        {apply.error && !Object.keys(fields).length && <ErrorBox error={apply.error} />}
      </div>
    </Modal>
  );
}

// ---- brand owner --------------------------------------------------------------------------

type Tab = "overview" | "applications" | "invitations" | "agreements" | "results";

function Owner({ campaign: c }: { campaign: Campaign }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<null | "cancel">(null);
  const act = (path: string, success: string) => useAction(() => api<{ campaign: Campaign }>(`/campaigns/${c.id}/${path}`, { method: "POST" }), { invalidate: ["/campaigns", "/plans"], success });
  const publish = act("publish", "Campaign is live");
  const pause = act("pause", "Campaign paused");
  const cancel = act("cancel", "Campaign cancelled");
  const upgrade = [publish.error, pause.error].find((e) => e instanceof ApiError && e.code === "PLAN_UPGRADE_REQUIRED");

  return (
    <>
      <PageHeader
        title={c.title}
        subtitle="Your campaign"
        actions={
          <>
            {["DRAFT", "PAUSED"].includes(c.status) && <Button loading={publish.isPending} onClick={() => publish.mutate(undefined)}>Publish</Button>}
            {c.status === "OPEN" && <Button variant="ghost" loading={pause.isPending} onClick={() => pause.mutate(undefined)}>Pause</Button>}
            {!["CANCELLED", "COMPLETED"].includes(c.status) && <Button variant="ghost" onClick={() => setEditing(true)}>Edit</Button>}
            {!["CANCELLED", "COMPLETED"].includes(c.status) && <Button variant="danger" onClick={() => setConfirm("cancel")}>Cancel</Button>}
          </>
        }
      />
      <Summary c={c} />
      {Boolean(upgrade) && (
        <div className="mb-4 space-y-2"><ErrorBox error={upgrade} /><Link href="/billing" className="text-sm font-medium underline">See plans</Link></div>
      )}
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[{ id: "overview", label: "Overview" }, { id: "applications", label: "Applications" }, { id: "invitations", label: "Invitations" }, { id: "agreements", label: "Agreements" }, { id: "results", label: "Results" }]}
      />
      {tab === "overview" && <Overview c={c} />}
      {tab === "applications" && <Applications campaign={c} />}
      {tab === "invitations" && <Invitations campaign={c} />}
      {tab === "agreements" && <CampaignAgreements id={c.id} />}
      {tab === "results" && <Results id={c.id} />}
      <EditModal campaign={c} open={editing} onClose={() => setEditing(false)} />
      <ConfirmModal open={confirm === "cancel"} onClose={() => setConfirm(null)} danger title="Cancel this campaign?" text="Applicants are told it's closed. Agreements already signed are not affected." confirmLabel="Cancel campaign" loading={cancel.isPending} onConfirm={() => cancel.mutate(undefined, { onSuccess: () => setConfirm(null) })} />
    </>
  );
}

function Applications({ campaign: c }: { campaign: Campaign }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [note, setNote] = useState<{ app: Application; action: "SHORTLIST" | "APPROVE" | "REJECT" } | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const query = useApi<Paged<Application>>(`/campaigns/${c.id}/applications`, { status, page, limit: 10 }, { keep: true });
  const review = useAction(
    (v: { id: string; action: string; reviewNote?: string }) => api(`/campaigns/${c.id}/applications/${v.id}`, { method: "PATCH", body: { action: v.action, reviewNote: v.reviewNote || undefined } }),
    { invalidate: ["/campaigns", "/agreements"], success: (_r) => "Application updated", onSuccess: () => { setNote(null); setReviewNote(""); } },
  );

  return (
    <>
      <div className="mb-4 max-w-xs">
        <SelectField value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} options={["APPLIED", "SHORTLISTED", "APPROVED", "REJECTED", "WITHDRAWN"].map((s) => ({ value: s, label: humanize(s) }))} placeholder="All statuses" />
      </div>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No applications yet" text="They'll show up here as creators apply." />}>
        {(d) => (
          <>
            <div className="space-y-3">
              {d.items.map((a) => (
                <Card key={a.id} className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Avatar name={a.creator?.displayName ?? "?"} src={a.creator?.avatarUrl ?? null} size={40} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/creators/${a.creator?.handle}`} className="font-medium underline">{a.creator?.displayName}</Link>
                      <p className="text-xs text-muted">{humanize(a.targetPlatform)} · {compact(a.followersSnapshot)} followers · {a.engagementSnapshot != null ? `${a.engagementSnapshot}% engagement` : "engagement n/a"}</p>
                    </div>
                    <div className="text-right text-sm"><p className="font-medium">{formatMoney(a.proposedRate, a.currency)}</p><p className="text-xs text-muted">asking</p></div>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-muted">{a.pitch}</p>
                  {!a.meetsCriteria && <Badge tone="amber">Doesn't meet all requirements</Badge>}
                  <div className="flex flex-wrap gap-2">
                    {["APPLIED", "SHORTLISTED"].includes(a.status) && (
                      <>
                        <Button size="sm" onClick={() => setNote({ app: a, action: "APPROVE" })}>Approve</Button>
                        {a.status === "APPLIED" && <Button size="sm" variant="ghost" onClick={() => setNote({ app: a, action: "SHORTLIST" })}>Shortlist</Button>}
                        <Button size="sm" variant="danger" onClick={() => setNote({ app: a, action: "REJECT" })}>Reject</Button>
                      </>
                    )}
                    {["APPLIED", "SHORTLISTED", "APPROVED"].includes(a.status) && <MessageButton applicationId={a.id} />}
                  </div>
                </Card>
              ))}
            </div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      <Modal
        open={note !== null}
        onClose={() => setNote(null)}
        title={note ? `${humanize(note.action)} ${note.app.creator?.displayName ?? ""}` : ""}
        footer={<><Button variant="ghost" onClick={() => setNote(null)}>Cancel</Button><Button loading={review.isPending} onClick={() => note && review.mutate({ id: note.app.id, action: note.action, reviewNote })}>Confirm</Button></>}
      >
        <div className="space-y-3 text-sm">
          {note?.action === "APPROVE" && <p className="text-muted">Approving creates an agreement for both of you to sign.</p>}
          <TextAreaField label="Note to the creator (optional)" rows={3} value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} />
        </div>
      </Modal>
    </>
  );
}

function Invitations({ campaign: c }: { campaign: Campaign }) {
  const query = useApi<Paged<Invitation>>(`/campaigns/${c.id}/invitations`, { limit: 50 });
  const cancel = useAction((inviteId: string) => api(`/campaigns/${c.id}/invitations/${inviteId}`, { method: "DELETE" }), { invalidate: [`/campaigns/${c.id}`], success: "Invitation cancelled" });
  return (
    <>
      <p className="mb-4 text-sm text-muted">Invite creators from <Link href="/creators" className="underline">Find creators</Link> — choose this campaign when you click Invite.</p>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No invitations sent" />}>
        {(d) => (
          <div className="space-y-2.5">
            {d.items.map((i) => (
              <Card key={i.id} className="flex flex-wrap items-center gap-3 !p-4">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-medium">{i.creator?.displayName ?? "Creator"}</p>
                  <p className="text-xs text-muted">{humanize(i.targetPlatform)} · offered {formatMoney(i.offeredRate, i.currency)}</p>
                </div>
                <StatusBadge status={i.status} />
                {i.status === "PENDING" && <Button size="sm" variant="ghost" loading={cancel.isPending} onClick={() => cancel.mutate(i.id)}>Cancel</Button>}
                {["PENDING", "ACCEPTED"].includes(i.status) && <MessageButton invitationId={i.id} />}
              </Card>
            ))}
          </div>
        )}
      </QueryState>
    </>
  );
}

function CampaignAgreements({ id }: { id: string }) {
  const query = useApi<Paged<Agreement>>(`/agreements/by-campaign/${id}`, { limit: 50 });
  return (
    <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No agreements yet" text="Approve an applicant to create one." />}>
      {(d) => <div className="space-y-2.5">{d.items.map((a) => <AgreementRow key={a.id} agreement={a} as="BRAND" />)}</div>}
    </QueryState>
  );
}

type Totals = { views: number; likes: number; comments: number; shares: number; reach: number; posts: number };
function Results({ id }: { id: string }) {
  const query = useApi<{ summary: { totals: Totals; costPerThousandViews: number | null } }>(`/analytics/campaigns/${id}/summary`);
  if (query.isPending) return <Loading />;
  if (query.error) return <Empty title="No results yet" text="Numbers appear once creators add their live posts." />;
  const t = query.data!.summary.totals;
  const cpm = query.data!.summary.costPerThousandViews;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {([["Posts", t.posts], ["Views", t.views], ["Likes", t.likes], ["Comments", t.comments], ["Shares", t.shares], ["Reach", t.reach]] as const).map(([k, v]) => (
        <Card key={k} className="!p-4"><p className="text-xs text-muted">{k}</p><p className="h-display text-2xl">{compact(v)}</p></Card>
      ))}
      <Card className="!p-4"><p className="text-xs text-muted">Cost per 1,000 views</p><p className="h-display text-2xl">{cpm != null ? formatMoney(cpm) : "—"}</p></Card>
    </div>
  );
}

function EditModal({ campaign: c, open, onClose }: { campaign: Campaign; open: boolean; onClose: () => void }) {
  const [title, setTitle] = useState(c.title);
  const [description, setDescription] = useState(c.description);
  const [min, setMin] = useState(String(c.budgetMinPerCreator));
  const [max, setMax] = useState(String(c.budgetMaxPerCreator));
  const [deadline, setDeadline] = useState(c.applicationDeadline?.slice(0, 10) ?? "");
  const [end, setEnd] = useState(c.endDate.slice(0, 10));
  const save = useAction(
    () => api(`/campaigns/${c.id}`, { method: "PATCH", body: { title: title.trim(), description: description.trim(), budgetMinPerCreator: Number(min), budgetMaxPerCreator: Number(max), applicationDeadline: deadline ? dateInputToIso(deadline, true) : null, endDate: dateInputToIso(end, true) } }),
    { invalidate: ["/campaigns"], success: "Campaign updated", onSuccess: onClose, silent: true },
  );
  const f = fieldErrors(save.error);
  return (
    <Modal open={open} onClose={onClose} title="Edit campaign" wide footer={<><Button variant="ghost" onClick={onClose}>Close</Button><Button loading={save.isPending} onClick={() => save.mutate(undefined)}>Save</Button></>}>
      <div className="space-y-4">
        <p className="text-xs text-muted">Once creators have been accepted, some fields are locked.</p>
        <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} error={f.title} />
        <TextAreaField label="Description" rows={5} value={description} onChange={(e) => setDescription(e.target.value)} error={f.description} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Budget min" type="number" value={min} onChange={(e) => setMin(e.target.value)} error={f.budgetMinPerCreator} />
          <TextField label="Budget max" type="number" value={max} onChange={(e) => setMax(e.target.value)} error={f.budgetMaxPerCreator} />
          <TextField label="Applications close" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} error={f.applicationDeadline} />
          <TextField label="Ends" type="date" value={end} onChange={(e) => setEnd(e.target.value)} error={f.endDate} />
        </div>
        {save.error && !Object.keys(f).length && <ErrorBox error={save.error} />}
      </div>
    </Modal>
  );
}
