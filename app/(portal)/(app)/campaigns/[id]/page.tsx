"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { BarChart3, CalendarDays, Coins, Eye, FileText, Gauge, Heart, MessageCircle, Pause, Pencil, Route, Search, Send, Share2, TriangleAlert, Users, XCircle } from "lucide-react";
import { ChartCard, ChartEmpty, Donut, HBars, Kpi, chartColor, type BarRow, type Slice } from "@/components/app/charts";
import { AgreementRow, MessageButton } from "@/components/app/common";
import { CreateAgreementButton } from "@/components/app/CreateAgreementButton";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { useMeta } from "@/lib/meta";
import { useToast } from "@/components/Toast";
import { focusFirstInvalid } from "@/lib/validate";
import { Avatar, Badge, BudgetField, Button, ConfirmButton, Card, ChipSelect, ConfirmModal, DateField, DefinitionList, Empty, ErrorBox, LinkButton, Loading, Modal, PageHeader, Pagination, QueryState, ScaleField, SectionTitle, SelectField, StatusBadge, Switch, Tabs, Tags, TextAreaField, TextField } from "@/components/ui";
import { api, ApiError, fieldErrors, newIdempotencyKey } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDaysIso, compact, daysUntil, dateInputToIso, formatBudget, formatDate, formatMoney, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Agreement, Application, Campaign, Invitation, Paged, SocialAccount, TrackedPost } from "@/lib/types";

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
      {c.createdBySupport && <Badge tone="blue">Created by support</Badge>}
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
  // An invited creator answers the invitation instead of applying (the API refuses it too).
  const invites = useApi<Paged<Invitation>>("/campaigns/invitations/mine", { limit: 100 });
  const invite = invites.data?.items.find((i) => i.campaignId === c.id && (i.status === "ACCEPTED" || (i.status === "PENDING" && (!i.expiresAt || new Date(i.expiresAt) > new Date()))));
  // Wait for both lists, so Apply never flashes up for someone who turns out to be invited.
  const canApply = c.status === "OPEN" && !existing && !invite && !mine.isPending && !invites.isPending;
  const invitedActions = invite && (
    <>
      <StatusBadge status={invite.status} />
      <MessageButton invitationId={invite.id} />
      {invite.status === "PENDING" && <LinkButton href="/my-work?tab=invitations">Respond to invitation</LinkButton>}
    </>
  );

  return (
    <>
      <PageHeader
        title={c.title}
        subtitle={c.brand && <Link href={`/brands/${c.brand.handle}`} className="inline-flex items-center gap-2 underline"><Avatar name={c.brand.companyName} src={c.brand.logoUrl} size={20} />{c.brand.companyName}</Link>}
        actions={existing ? <><StatusBadge status={existing.status} /><MessageButton applicationId={existing.id} /></> : invite ? invitedActions : canApply ? <Button onClick={() => setApplying(true)}>Apply</Button> : null}
      />
      <Summary c={c} />
      <Overview c={c} />
      {creator && <ApplyModal campaign={c} open={applying} onClose={() => setApplying(false)} />}
    </>
  );
}

/**
 * Applying on a platform needs a CONNECTED account on it (the API enforces this too). The form
 * reads the creator's own accounts, so it can say which platforms are missing before they submit.
 */
function ApplyModal({ campaign: c, open, onClose }: { campaign: Campaign; open: boolean; onClose: () => void }) {
  const social = useApi<{ accounts: SocialAccount[] }>("/social/accounts", { limit: 100 });
  const loaded = social.data !== undefined;
  const connected = new Set<string>((social.data?.accounts ?? []).filter((a) => a.status === "CONNECTED").map((a) => a.platform));
  const quotaPlatforms = c.platformQuotas?.map((q) => q.platform) ?? [];
  const usable = quotaPlatforms.filter((p) => connected.has(p));
  const missing = quotaPlatforms.filter((p) => !connected.has(p));
  const [picked, setPicked] = useState<string | null>(null);
  // Until the creator picks, default to a platform they can use.
  const platform = picked ?? usable[0] ?? quotaPlatforms[0] ?? "";
  const platformMissing = loaded && platform !== "" && !connected.has(platform);
  const [rate, setRate] = useState(String(c.budgetMinPerCreator));
  const [pitch, setPitch] = useState("");
  const apply = useAction(
    () => api(`/campaigns/${c.id}/applications`, { method: "POST", body: { targetPlatform: platform, proposedRate: Number(rate), pitch: pitch.trim() }, idempotencyKey: newIdempotencyKey() }),
    { invalidate: ["/campaigns"], success: "Application sent", onSuccess: onClose },
  );
  const fields = fieldErrors(apply.error);
  return (
    <Modal open={open} onClose={onClose} title="Apply to this campaign" tone="success" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={apply.isPending} disabled={!loaded || !platform || platformMissing || rate.trim() === "" || pitch.trim().length < 10} onClick={() => apply.mutate(undefined)}>Send application</Button></>}>
      <div className="space-y-4">
        {social.isError && <ErrorBox error={social.error} />}
        <SelectField
          label="Platform"
          value={platform}
          onChange={(e) => setPicked(e.target.value)}
          options={quotaPlatforms.map((p) => ({ value: p, label: loaded && !connected.has(p) ? `${humanize(p)} · not connected` : humanize(p) }))}
          error={fields.targetPlatform}
          hint={!loaded ? "Checking your connected accounts…" : undefined}
        />
        {loaded && platformMissing && usable.length > 0 && (
          <div className="flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm sm:flex-row sm:items-center">
            <TriangleAlert className="size-5 shrink-0 text-amber-600" />
            <div className="flex-1">
              <p className="font-medium">You can&apos;t apply on {humanize(platform)} yet.</p>
              <p className="text-muted">
                This application needs a connected {humanize(platform)} account, and yours isn&apos;t connected.
                {usable.length > 0 ? ` Connect it, or pick ${usable.map(humanize).join(" or ")}, which you've already connected.` : " Connect it to continue."}
              </p>
            </div>
            <LinkButton href="/social" size="sm" variant="primary">Connect {humanize(platform)}</LinkButton>
          </div>
        )}
        {loaded && usable.length === 0 && (
          <div className="flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm sm:flex-row sm:items-center">
            <TriangleAlert className="size-5 shrink-0 text-amber-600" />
            <p className="flex-1"><span className="font-medium">No platform for this campaign is connected.</span> Connect {missing.map(humanize).join(" or ")} to apply.</p>
            <LinkButton href="/social" size="sm" variant="primary">Connect accounts</LinkButton>
          </div>
        )}
        <BudgetField required label="Your rate" currency={c.currency} value={rate} onChange={setRate} error={fields.proposedRate} hint={`Brand's range: ${formatBudget(c.budgetMinPerCreator, c.budgetMaxPerCreator, c.currency)}`} />
        <TextAreaField label="Pitch" rows={5} value={pitch} onChange={(e) => setPitch(e.target.value)} error={fields.pitch} hint="Why you're a good fit. At least 10 characters." />
      </div>
    </Modal>
  );
}

// ---- brand owner --------------------------------------------------------------------------

type Tab = "overview" | "applications" | "invitations" | "agreements" | "results";

function Owner({ campaign: c }: { campaign: Campaign }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<null | "cancel" | "publish" | "pause">(null);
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
        actionsBelow
        actions={
          <>
            <LinkButton href={`/campaigns/${c.id}/roadmap`} variant="ghost"><Route className="size-4" /> View full roadmap</LinkButton>
            {!["CANCELLED", "COMPLETED"].includes(c.status) && <LinkButton href={`/campaigns/${c.id}/creators`} variant="ghost"><Search className="size-4" /> Find creators</LinkButton>}
            {["DRAFT", "PAUSED"].includes(c.status) && <Button onClick={() => setConfirm("publish")}><Send className="size-4" /> Publish</Button>}
            {c.status === "OPEN" && <Button variant="ghost" onClick={() => setConfirm("pause")}><Pause className="size-4" /> Pause</Button>}
            {!["CANCELLED", "COMPLETED"].includes(c.status) && <Button variant="ghost" onClick={() => setEditing(true)}><Pencil className="size-4" /> Edit</Button>}
            {!["CANCELLED", "COMPLETED"].includes(c.status) && <Button variant="danger" onClick={() => setConfirm("cancel")}><XCircle className="size-4" /> Cancel</Button>}
          </>
        }
      />
      <Summary c={c} />
      <OwnerNumbers c={c} />
      {Boolean(upgrade) && (
        <p className="mb-4 text-sm">Your plan doesn't allow this yet. <Link href="/billing" className="font-medium underline">See plans</Link></p>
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
      {/* Mounted only while open, so it always starts from the campaign's current values. */}
      {editing && <EditModal campaign={c} open onClose={() => setEditing(false)} />}
      <ConfirmModal open={confirm === "publish"} onClose={() => setConfirm(null)} tone="success" title={c.status === "PAUSED" ? "Resume this campaign?" : "Publish this campaign?"} text={c.visibility === "PRIVATE" ? "It goes live for the creators you invite. Check the details first." : "It goes live and creators can find it and apply. Check the details first."} confirmLabel={c.status === "PAUSED" ? "Resume" : "Publish"} loading={publish.isPending} onConfirm={() => publish.mutate(undefined, { onSuccess: () => setConfirm(null) })} />
      <ConfirmModal open={confirm === "pause"} onClose={() => setConfirm(null)} title="Pause this campaign?" text="Creators can't apply while it is paused. Applications you already have stay as they are, and you can publish again any time." confirmLabel="Pause" loading={pause.isPending} onConfirm={() => pause.mutate(undefined, { onSuccess: () => setConfirm(null) })} />
      <ConfirmModal open={confirm === "cancel"} onClose={() => setConfirm(null)} danger title="Cancel this campaign?" text="Applicants are told it's closed. Agreements already signed are not affected." confirmLabel="Cancel campaign" loading={cancel.isPending} onConfirm={() => cancel.mutate(undefined, { onSuccess: () => setConfirm(null) })} />
    </>
  );
}

const APPLICATION_SORTS = [{ value: "newest", label: "Newest" }, { value: "followers_desc", label: "Most followers" }, { value: "engagement_desc", label: "Best engagement" }, { value: "rate_asc", label: "Lowest ask" }];

function Applications({ campaign: c }: { campaign: Campaign }) {
  const { options } = useMeta();
  const [status, setStatus] = useState("");
  const [platform, setPlatform] = useState("");
  const [fit, setFit] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const active = [status, platform, fit, sort !== "newest"].filter(Boolean).length;
  const [note, setNote] = useState<{ app: Application; action: "SHORTLIST" | "APPROVE" | "REJECT" } | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const query = useApi<Paged<Application>>(`/campaigns/${c.id}/applications`, { status, platform, meetsCriteria: fit, sort, page, limit: 10 }, { keep: true });
  const review = useAction(
    (v: { id: string; action: string; reviewNote?: string }) => api(`/campaigns/${c.id}/applications/${v.id}`, { method: "PATCH", body: { action: v.action, reviewNote: v.reviewNote || undefined } }),
    { invalidate: ["/campaigns", "/agreements"], success: (_r) => "Application updated", onSuccess: () => { setNote(null); setReviewNote(""); } },
  );

  return (
    <>
      <FilterPanel active={active} onClear={() => { setStatus(""); setPlatform(""); setFit(""); setSort("newest"); setPage(1); }}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FilterSelect label="Status" value={status} allLabel="All statuses" options={["APPLIED", "SHORTLISTED", "APPROVED", "REJECTED", "WITHDRAWN"].map((s) => ({ value: s, label: humanize(s) }))} onChange={(v) => { setStatus(v); setPage(1); }} />
          <FilterSelect label="Platform" value={platform} allLabel="All platforms" options={options("platforms")} onChange={(v) => { setPlatform(v); setPage(1); }} />
          <FilterSelect label="Requirements" value={fit} allLabel="Any" options={[{ value: "true", label: "Meets requirements" }, { value: "false", label: "Doesn't meet all" }]} onChange={(v) => { setFit(v); setPage(1); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={APPLICATION_SORTS} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title={active ? "No applications match" : "No applications yet"} text={active ? "Try removing a filter." : "They'll show up here as creators apply."} icon={<Users className="size-5" />} />}>
        {(d) => (
          <>
            <p className="mb-3 text-xs text-muted">{d.pagination.total} application{d.pagination.total === 1 ? "" : "s"}</p>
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
                    {a.createdBySupport && <Badge tone="blue">Created by support</Badge>}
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
                    {["APPLIED", "SHORTLISTED", "APPROVED"].includes(a.status) && <CreateAgreementButton campaignId={c.id} creatorId={a.creatorId} platform={a.targetPlatform} source={{ applicationId: a.id }} />}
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
        tone={note?.action === "REJECT" ? "danger" : note?.action === "APPROVE" ? "success" : "info"}
        title={note ? `${humanize(note.action)} ${note.app.creator?.displayName ?? ""}` : ""}
        footer={<><Button variant="ghost" onClick={() => setNote(null)}>Cancel</Button><Button loading={review.isPending} onClick={() => note && review.mutate({ id: note.app.id, action: note.action, reviewNote })}>Confirm</Button></>}
      >
        <div className="space-y-3 text-sm">
          {note?.action === "APPROVE" && <p className="text-muted">Approving confirms the creator. Create the agreement once you have agreed the price and deliverables.</p>}
          <TextAreaField label="Note to the creator (optional)" rows={3} value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} />
        </div>
      </Modal>
    </>
  );
}

const INVITATION_STATUSES = ["PENDING", "ACCEPTED", "DECLINED", "EXPIRED", "CANCELLED"] as const;
const INVITATION_SORTS = [{ value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }, { value: "rate_desc", label: "Offer: high to low" }, { value: "rate_asc", label: "Offer: low to high" }];

function Invitations({ campaign: c }: { campaign: Campaign }) {
  const { options } = useMeta();
  const [status, setStatus] = useState("");
  const [platform, setPlatform] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const active = [status, platform, sort !== "newest"].filter(Boolean).length;
  const query = useApi<Paged<Invitation> & { summary?: Partial<Record<(typeof INVITATION_STATUSES)[number], number>> }>(`/campaigns/${c.id}/invitations`, { status, platform, sort, page, limit: 10 }, { keep: true });
  const cancel = useAction((inviteId: string) => api(`/campaigns/${c.id}/invitations/${inviteId}`, { method: "DELETE" }), { invalidate: [`/campaigns/${c.id}`], success: "Invitation cancelled" });
  const counts = query.data?.summary;
  return (
    <>
      <p className="mb-4 text-sm text-muted">Invite creators from <Link href={`/campaigns/${c.id}/creators`} className="underline">Matching creators</Link>, the ones who meet this campaign's requirements, or from <Link href="/creators" className="underline">Find creators</Link>.</p>
      <FilterPanel active={active} onClear={() => { setStatus(""); setPlatform(""); setSort("newest"); setPage(1); }}>
        <div className="grid gap-3 sm:grid-cols-3">
          <FilterSelect label="Status" value={status} allLabel="All statuses" options={INVITATION_STATUSES.map((v) => ({ value: v, label: counts ? `${humanize(v)} (${counts[v] ?? 0})` : humanize(v) }))} onChange={(v) => { setStatus(v); setPage(1); }} />
          <FilterSelect label="Platform" value={platform} allLabel="All platforms" options={options("platforms")} onChange={(v) => { setPlatform(v); setPage(1); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={INVITATION_SORTS} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title={active ? "No invitations match" : "No invitations sent"} text={active ? "Try removing a filter." : undefined} icon={<Users className="size-5" />} />}>
        {(d) => (
          <>
            <p className="mb-3 text-xs text-muted">{d.pagination.total} invitation{d.pagination.total === 1 ? "" : "s"}</p>
            <div className="space-y-2.5">
              {d.items.map((i) => (
                <Card key={i.id} className="flex flex-wrap items-center gap-3 !p-4">
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium">{i.creator?.displayName ?? "Creator"}</p>
                    <p className="text-xs text-muted">{humanize(i.targetPlatform)} · offered {formatMoney(i.offeredRate, i.currency)} · sent {formatDate(i.createdAt)}</p>
                  </div>
                  <StatusBadge status={i.status} />
                  {i.createdBySupport && <Badge tone="blue">Created by support</Badge>}
                  {i.status === "PENDING" && <ConfirmButton size="sm" variant="ghost" loading={cancel.isPending} onConfirm={() => cancel.mutate(i.id)} confirm={{ title: "Cancel this invitation?", text: "The creator can no longer accept it.", confirmLabel: "Cancel invitation", tone: "danger" }}>Cancel</ConfirmButton>}
                  {["PENDING", "ACCEPTED"].includes(i.status) && <CreateAgreementButton campaignId={c.id} creatorId={i.creatorId} platform={i.targetPlatform} source={{ invitationId: i.id }} />}
                  {["PENDING", "ACCEPTED"].includes(i.status) && <MessageButton invitationId={i.id} />}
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

function CampaignAgreements({ id }: { id: string }) {
  const query = useApi<Paged<Agreement>>(`/agreements/by-campaign/${id}`, { limit: 50 });
  return (
    <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No agreements yet" text="Create one from an application or invitation." />}>
      {(d) => <div className="space-y-2.5">{d.items.map((a) => <AgreementRow key={a.id} agreement={a} as="BRAND" />)}</div>}
    </QueryState>
  );
}

type Totals = { views: number; likes: number; comments: number; shares: number; reach: number; posts: number };
type Bucket = Totals & { platform?: string; creatorId?: string };
type Summary = { totals: Totals; costPerThousandViews: number | null; byPlatform: Bucket[]; byCreator: Bucket[]; topPosts: TrackedPost[] };

function Results({ id }: { id: string }) {
  const query = useApi<{ summary: Summary }>(`/analytics/campaigns/${id}/summary`);
  const people = useApi<Paged<Agreement>>(`/agreements/by-campaign/${id}`, { limit: 100 });
  if (query.isPending) return <Loading />;
  if (query.error) return <Empty title="No results yet" text="Numbers appear once creators add their live posts." icon={<BarChart3 className="size-5" />} />;
  const { totals: t, costPerThousandViews: cpm, byPlatform, byCreator, topPosts } = query.data!.summary;
  const names = new Map((people.data?.items ?? []).map((a) => [a.creator.id, a.creator.displayName]));
  const engagement = t.likes + t.comments + t.shares;
  return (
    <div className="space-y-4">
      <section aria-label="Campaign results" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Posts live" value={t.posts} icon={<FileText className="size-4" />} color="var(--chart-1)" />
        <Kpi label="Views" value={compact(t.views)} hint={t.reach ? `${compact(t.reach)} reach` : undefined} icon={<Eye className="size-4" />} color="var(--chart-5)" />
        <Kpi label="Likes" value={compact(t.likes)} hint={t.views ? `${((t.likes / t.views) * 100).toFixed(1)}% of views` : undefined} icon={<Heart className="size-4" />} color="var(--chart-4)" />
        <Kpi label="Comments" value={compact(t.comments)} icon={<MessageCircle className="size-4" />} color="var(--chart-2)" />
        <Kpi label="Shares" value={compact(t.shares)} icon={<Share2 className="size-4" />} color="var(--chart-3)" />
        <Kpi label="Engagements" value={compact(engagement)} hint="Likes, comments and shares" icon={<Gauge className="size-4" />} color="var(--chart-6)" />
        <Kpi label="Cost per 1,000 views" value={cpm != null ? formatMoney(cpm) : "—"} icon={<Coins className="size-4" />} color="var(--chart-1)" />
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <ChartCard title="Views by platform">
          {byPlatform.some((p) => p.views > 0) ? <Donut centerLabel="views" format={compact} slices={byPlatform.map((p, i): Slice => ({ label: humanize(p.platform), value: p.views, color: chartColor(i) }))} /> : <ChartEmpty text="No views yet." />}
        </ChartCard>
        <ChartCard title="Views by creator">
          {byCreator.some((p) => p.views > 0) ? <HBars format={compact} rows={byCreator.map((p, i): BarRow => ({ label: names.get(p.creatorId ?? "") ?? `Creator ${i + 1}`, value: p.views, color: chartColor(i) }))} /> : <ChartEmpty text="No views yet." />}
        </ChartCard>
      </div>
      {topPosts.length > 0 && (
        <ChartCard title="Top posts" subtitle="By views">
          <ul className="divide-y divide-line">
            {topPosts.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2.5 text-sm">
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{p.title ?? p.deliverableTitle}</p><p className="truncate text-xs text-muted">{humanize(p.platform)}</p></div>
                <span className="shrink-0 font-medium">{compact(p.metrics.views)} <span className="text-xs font-normal text-muted">views</span></span>
              </li>
            ))}
          </ul>
        </ChartCard>
      )}
    </div>
  );
}

/** Slots, budget and timing at a glance, above the tabs. */
function OwnerNumbers({ c }: { c: Campaign }) {
  const left = daysUntil(c.applicationDeadline ?? c.endDate);
  return (
    <section aria-label="Campaign numbers" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Kpi label="Creators accepted" value={`${c.totalCreatorsAccepted}/${c.totalCreatorsNeeded}`} hint={c.totalCreatorsAccepted >= c.totalCreatorsNeeded ? "All slots filled" : `${c.totalCreatorsNeeded - c.totalCreatorsAccepted} slot${c.totalCreatorsNeeded - c.totalCreatorsAccepted === 1 ? "" : "s"} open`} icon={<Users className="size-4" />} color="var(--chart-6)" />
      <Kpi label="Budget per creator" value={c.compensationType === "BARTER" ? "Barter" : formatBudget(c.budgetMinPerCreator, c.budgetMaxPerCreator, c.currency)} icon={<Coins className="size-4" />} color="var(--chart-1)" />
      <Kpi label="Platforms" value={c.platformQuotas?.length ?? 0} hint={c.platformQuotas?.map((q) => humanize(q.platform)).join(", ")} icon={<Share2 className="size-4" />} color="var(--chart-5)" />
      <Kpi label={c.applicationDeadline ? "Applications close" : "Ends"} value={left === null ? "—" : left < 0 ? "Closed" : left === 0 ? "Today" : `${left}d`} hint={formatDate(c.applicationDeadline ?? c.endDate)} icon={<CalendarDays className="size-4" />} color="var(--chart-3)" />
    </section>
  );
}

function EditModal({ campaign: c, open, onClose }: { campaign: Campaign; open: boolean; onClose: () => void }) {
  const { options } = useMeta();
  const toast = useToast();
  const str = (n: number | null) => (n === null || n === undefined ? "" : String(n));
  const day = () => new Date().toLocaleDateString("en-CA");
  const [title, setTitle] = useState(c.title);
  const [description, setDescription] = useState(c.description);
  const [min, setMin] = useState(String(c.budgetMinPerCreator));
  const [max, setMax] = useState(String(c.budgetMaxPerCreator));
  const [start, setStart] = useState(c.startDate.slice(0, 10));
  const [end, setEnd] = useState(c.endDate.slice(0, 10));
  const [deadline, setDeadline] = useState(c.applicationDeadline?.slice(0, 10) ?? "");
  const [minFollowers, setMinFollowers] = useState(str(c.minFollowers));
  const [maxFollowers, setMaxFollowers] = useState(str(c.maxFollowers));
  const [minAvgViews, setMinAvgViews] = useState(str(c.minAvgViews));
  const [minEngagement, setMinEngagement] = useState(str(c.minEngagementRate));
  const [niches, setNiches] = useState<string[]>(c.requiredNiches);
  const [strict, setStrict] = useState(c.strictRequirements);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const orNull = (v: string) => (v.trim() === "" ? null : Number(v));

  /** Only what the person actually changed, so an untouched form sends nothing (and locked fields are never re-sent). */
  const changes = () => {
    const out: Record<string, unknown> = {};
    if (title.trim() !== c.title) out.title = title.trim();
    if (description.trim() !== c.description) out.description = description.trim();
    if (Number(min) !== c.budgetMinPerCreator) out.budgetMinPerCreator = Number(min);
    if (Number(max || min) !== c.budgetMaxPerCreator) out.budgetMaxPerCreator = Number(max || min);
    if (start !== c.startDate.slice(0, 10)) out.startDate = dateInputToIso(start);
    if (end !== c.endDate.slice(0, 10)) out.endDate = dateInputToIso(end, true);
    if (deadline !== (c.applicationDeadline?.slice(0, 10) ?? "")) out.applicationDeadline = deadline ? dateInputToIso(deadline, true) : null;
    if (orNull(minFollowers) !== (c.minFollowers ?? null)) out.minFollowers = orNull(minFollowers);
    if (orNull(maxFollowers) !== (c.maxFollowers ?? null)) out.maxFollowers = orNull(maxFollowers);
    if (orNull(minAvgViews) !== (c.minAvgViews ?? null)) out.minAvgViews = orNull(minAvgViews);
    if (orNull(minEngagement) !== (c.minEngagementRate ?? null)) out.minEngagementRate = orNull(minEngagement);
    if ([...niches].sort().join("|") !== [...c.requiredNiches].sort().join("|")) out.requiredNiches = niches;
    if (strict !== c.strictRequirements) out.strictRequirements = strict;
    return out;
  };
  const dirty = Object.keys(changes()).length > 0;

  const save = useAction(
    () => api(`/campaigns/${c.id}`, { method: "PATCH", body: changes() }),
    { invalidate: ["/campaigns"], success: "Campaign updated", onSuccess: onClose },
  );
  const f = { ...fieldErrors(save.error), ...problems };
  const clear = (...keys: string[]) => keys.some((k) => k in problems) && setProblems((p) => Object.fromEntries(Object.entries(p).filter(([k]) => !keys.includes(k))));

  function submit() {
    const e: Record<string, string> = {};
    if (title.trim().length < 3) e.title = "Give your campaign a title (at least 3 characters).";
    if (description.trim().length < 10) e.description = "Describe the campaign in at least 10 characters.";
    if (min.trim() === "") e.budgetMinPerCreator = "Enter the minimum budget per creator.";
    if (max.trim() !== "" && Number(max) < Number(min || 0)) e.budgetMaxPerCreator = "Maximum budget can't be lower than the minimum.";
    if (!start) e.startDate = "Choose when the campaign starts.";
    if (!end) e.endDate = "Choose when the campaign ends.";
    else if (start && end <= start) e.endDate = "The end date must be after the start date.";
    if (deadline && end && deadline > end) e.applicationDeadline = "Applications must close on or before the end date.";
    if (minFollowers.trim() && maxFollowers.trim() && Number(minFollowers) > Number(maxFollowers)) e.minFollowers = "Minimum followers can't be higher than the maximum.";
    if (minEngagement.trim() && (Number(minEngagement) < 0 || Number(minEngagement) > 100)) e.minEngagementRate = "Engagement rate must be between 0 and 100.";
    setProblems(e);
    if (!dirty) return; // nothing changed: nothing to send
    const n = Object.keys(e).length;
    if (n) {
      toast.error(n === 1 ? "Please fix the highlighted field." : `Please fix the ${n} highlighted fields.`);
      return focusFirstInvalid();
    }
    save.mutate(undefined);
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit campaign" tone="info" xl footer={<><Button variant="ghost" onClick={onClose}>Close</Button><Button loading={save.isPending} disabled={!dirty || !title.trim() || !description.trim() || min.trim() === "" || !start || !end} onClick={submit}>Save changes</Button></>}>
      <div className="space-y-6">
        <p className="text-xs text-muted">Once creators have been accepted, some fields are locked. {!dirty && "Change something to enable Save."}</p>

        <section className="space-y-4">
          <SectionTitle>Basics</SectionTitle>
          <TextField label="Title" value={title} onChange={(e) => { setTitle(e.target.value); clear("title"); }} error={f.title} maxLength={120} />
          <TextAreaField label="Description" rows={5} value={description} onChange={(e) => { setDescription(e.target.value); clear("description"); }} error={f.description} maxLength={3000} />
          <div className="grid gap-4 sm:grid-cols-2">
            <BudgetField label="Budget per creator, min" currency={c.currency} max={max ? Number(max) : undefined} value={min} onChange={(v) => { setMin(v); clear("budgetMinPerCreator"); }} error={f.budgetMinPerCreator} />
            <BudgetField label="Budget per creator, max (optional)" optional currency={c.currency} min={min ? Number(min) : undefined} value={max} onChange={(v) => { setMax(v); clear("budgetMaxPerCreator"); }} error={f.budgetMaxPerCreator} />
            <DateField label="Applications close (optional)" clearable min={day()} max={end || undefined} value={deadline} onChange={(v) => { setDeadline(v); clear("applicationDeadline"); }} error={f.applicationDeadline} />
            <div className="grid grid-cols-2 gap-3">
              <DateField label="Starts" min={day()} value={start} onChange={(v) => { setStart(v); if (end <= v) setEnd(addDaysIso(v, 30)); clear("startDate", "endDate"); }} error={f.startDate} />
              <DateField label="Ends" min={start ? addDaysIso(start, 1) : day()} value={end} onChange={(v) => { setEnd(v); clear("endDate", "applicationDeadline"); }} error={f.endDate} />
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <SectionTitle>Platforms and deliverables</SectionTitle>
          <div className="space-y-2">
            {(c.platformQuotas ?? []).map((q) => (
              <div key={q.id} className="rounded-lg border border-line p-3 text-sm">
                <p className="font-medium">{humanize(q.platform)} <span className="font-normal text-muted">· {q.creatorsNeeded} creator{q.creatorsNeeded === 1 ? "" : "s"}</span></p>
                <p className="text-xs text-muted">{q.deliverables.map((d) => `${d.quantity}× ${d.format}`).join(", ") || "No deliverables"}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted">Platforms and deliverables can't be changed after a campaign is created. Create a new campaign to change them.</p>
        </section>

        <section className="space-y-4">
          <SectionTitle>Who can apply</SectionTitle>
          <p className="-mt-2 text-sm text-muted">Everything here is optional. Leave a field empty for no limit.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <ScaleField label="Min followers (optional)" scale="followers" max={maxFollowers ? Number(maxFollowers) : undefined} value={minFollowers} onChange={(v) => { setMinFollowers(v); clear("minFollowers"); }} error={f.minFollowers} />
            <ScaleField label="Max followers (optional)" scale="followers" min={minFollowers ? Number(minFollowers) : undefined} value={maxFollowers} onChange={(v) => { setMaxFollowers(v); clear("minFollowers"); }} error={f.maxFollowers} />
            <ScaleField label="Min avg. views (optional)" scale="views" value={minAvgViews} onChange={setMinAvgViews} error={f.minAvgViews} />
            <ScaleField label="Min engagement % (optional)" scale="engagement" value={minEngagement} onChange={(v) => { setMinEngagement(v); clear("minEngagementRate"); }} error={f.minEngagementRate} />
          </div>
          <ChipSelect label="Niches (optional)" options={options("niches")} value={niches} onChange={setNiches} max={10} />
          <Switch label="Only creators who meet every requirement can apply" checked={strict} onChange={setStrict} />
        </section>
      </div>
    </Modal>
  );
}
