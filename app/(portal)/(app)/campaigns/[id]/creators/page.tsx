"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Check, MapPin, Send, Star, TriangleAlert, Users } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { DataView, ViewBar, useViewMode, type Column } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { BudgetField, Avatar, Badge, Button, Empty, LinkButton, Modal, PageHeader, Pagination, QueryState, Switch, Tags, TextAreaField, TextField } from "@/components/ui";
import { api, fieldErrors, newIdempotencyKey } from "@/lib/api";
import { compact, formatMoney, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Campaign, MatchingCreator, MatchingResult } from "@/lib/types";
import { cn } from "@/lib/format";

const SORTS = [
  { value: "followers_desc", label: "Most followers" },
  { value: "followers_asc", label: "Fewest followers" },
  { value: "engagement_desc", label: "Highest engagement" },
  { value: "top_rated", label: "Top rated" },
  { value: "rate_asc", label: "Rate: low to high" },
  { value: "rate_desc", label: "Rate: high to low" },
  { value: "newest", label: "Newest" },
];
const MAX_PER_SEND = 50;

export default function MatchingCreatorsPage() {
  return (
    <RoleGate role="BRAND">
      <Matches />
    </RoleGate>
  );
}

function Matches() {
  const { id } = useParams<{ id: string }>();
  const [view, setView] = useViewMode("matching-creators", "grid");
  const [sort, setSort] = useState("followers_desc");
  const [includeNear, setIncludeNear] = useState(false);
  const [city, setCity] = useState("");
  const [language, setLanguage] = useState("");
  const [minRating, setMinRating] = useState("");
  // Requirements the brand has unticked: the list is shown without them.
  const [off, setOff] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  // Picked creators stay picked while the filters or pages change.
  const [picked, setPicked] = useState<Record<string, MatchingCreator>>({});
  const [inviting, setInviting] = useState(false);

  const campaign = useApi<{ campaign: Campaign }>(`/campaigns/${id}`);
  const query = useApi<MatchingResult>(`/campaigns/${id}/matching-creators`, { sort, includeNear, city: city.trim(), language: language.trim(), minRating, ignore: off.join(","), page, limit: 12 }, { keep: true });
  const c = campaign.data?.campaign;

  const r = () => setPage(1);
  const active = [sort !== "followers_desc", includeNear, city, language, minRating].filter(Boolean).length;
  const clear = () => { setSort("followers_desc"); setIncludeNear(false); setCity(""); setLanguage(""); setMinRating(""); r(); };

  const remaining = query.data?.invites.remaining ?? null; // null: unlimited
  const [openedAt] = useState(() => Date.now());
  // The API's canInvite only looks at the status; it also refuses a campaign past its end date.
  const ended = !!c && new Date(c.endDate).getTime() <= openedAt;
  const canInvite = (query.data?.campaign.canInvite ?? false) && !ended;
  const chosen = Object.values(picked);
  const room = Math.min(MAX_PER_SEND, remaining ?? MAX_PER_SEND);
  const toggle = (m: MatchingCreator) =>
    setPicked((p) => {
      const next = { ...p };
      if (next[m.creator.id]) delete next[m.creator.id];
      else if (Object.keys(next).length < room) next[m.creator.id] = m;
      return next;
    });
  const full = chosen.length >= room;

  return (
    <>
      <PageHeader title="Matching creators" subtitle={c ? <>Creators who meet every requirement of <Link href={`/campaigns/${id}`} className="underline">{c.title}</Link></> : "Creators who meet every requirement of this campaign"} />

      {c && <Requirements c={c} off={off} onToggle={(k) => { setOff((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k])); r(); }} />}

      {query.data && !canInvite && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm sm:flex-row sm:items-center">
          <TriangleAlert className="size-5 shrink-0 text-amber-600" />
          <p className="flex-1">
            {ended ? (
              <><span className="font-medium">This campaign has ended.</span> You can look through the matches, but you can&apos;t invite anyone to it.</>
            ) : (
              <><span className="font-medium">Publish to invite.</span> This campaign is {query.data.campaign.status.toLowerCase()}. You can look through the matches now, and invite them once it is published.</>
            )}
          </p>
          <LinkButton href={`/campaigns/${id}`} variant="ghost">Go to campaign</LinkButton>
        </div>
      )}

      <FilterPanel active={active} onClear={clear} lead={<Switch label="Also show almost matches" checked={includeNear} onChange={(v) => { setIncludeNear(v); r(); }} />}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <TextField label="City" value={city} onChange={(e) => { setCity(e.target.value); r(); }} />
          <TextField label="Language" value={language} onChange={(e) => { setLanguage(e.target.value); r(); }} />
          <FilterSelect label="Rating" value={minRating} highlight={!!minRating} onChange={(v) => { setMinRating(v); r(); }} options={[{ value: "", label: "Any" }, { value: "3", label: "3 stars and up" }, { value: "4", label: "4 stars and up" }, { value: "4.5", label: "4.5 stars and up" }]} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "followers_desc"} onChange={(v) => { setSort(v); r(); }} options={SORTS} />
        </div>
      </FilterPanel>

      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No creators match yet" text={includeNear ? "Nobody is close to these requirements either. Try loosening them by editing the campaign." : "Turn on \"Also show almost matches\", or loosen the requirements by editing the campaign."} icon={<Users className="size-5" />} />}>
        {(d) => (
          <>
            <ViewBar mode={view} onMode={setView}>
              {d.counts.matches} match{d.counts.matches === 1 ? "" : "es"}{includeNear ? ` · ${d.counts.near} almost` : ""}
              {d.invites.remaining !== null && <> · {d.invites.remaining} invite{d.invites.remaining === 1 ? "" : "s"} left this month</>}
            </ViewBar>
            <div className={cn(chosen.length > 0 && "pb-24")}>
              <DataView
                items={d.items}
                mode={view}
                getKey={(m) => m.creator.id}
                renderCard={(m) => <MatchCard m={m} selected={!!picked[m.creator.id]} disabled={!canInvite || !m.match.eligible || (full && !picked[m.creator.id])} onToggle={() => toggle(m)} />}
                columns={columns(picked, canInvite, full, toggle)}
              />
              <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
            </div>
          </>
        )}
      </QueryState>

      {chosen.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-4 pt-3 backdrop-blur-md [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))] lg:left-60">
          <div className="mx-auto flex max-w-6xl items-center gap-3">
            <p className="min-w-0 flex-1 text-sm">
              <span className="font-medium">{chosen.length} selected</span>
              {full && <span className="block text-xs text-muted">{remaining !== null && remaining < MAX_PER_SEND ? "That's all your invites this month" : `Up to ${MAX_PER_SEND} at a time`}</span>}
            </p>
            <Button variant="ghost" onClick={() => setPicked({})}>Clear</Button>
            <Button onClick={() => setInviting(true)}><Send className="size-4" /> Invite {chosen.length}</Button>
          </div>
        </div>
      )}

      {inviting && c && <InviteMany campaign={c} chosen={chosen} onClose={() => setInviting(false)} onSent={() => { setInviting(false); setPicked({}); }} />}
    </>
  );
}

/** The campaign's requirements as ticks: untick one to see creators who don't meet it. */
function Requirements({ c, off, onToggle }: { c: Campaign; off: string[]; onToggle: (key: string) => void }) {
  const rules: { key: string; label: string }[] = [];
  if (c.minFollowers != null || c.maxFollowers != null) rules.push({ key: "followers", label: `${c.minFollowers != null ? compact(c.minFollowers) : "0"}–${c.maxFollowers != null ? compact(c.maxFollowers) : "no limit"} followers` });
  if (c.minEngagementRate != null) rules.push({ key: "engagement", label: `${c.minEngagementRate}%+ engagement` });
  if (c.requiredNiches.length > 0) rules.push({ key: "niches", label: `Niche: ${c.requiredNiches.map(humanize).join(", ")}` });
  if (c.requiredCountries?.length) rules.push({ key: "countries", label: `Country: ${c.requiredCountries.join(", ")}` });
  if (c.requiredLanguages?.length) rules.push({ key: "languages", label: `Language: ${c.requiredLanguages.join(", ")}` });
  if (c.requireVerifiedSocial) rules.push({ key: "verified", label: "Verified social account" });
  const platforms = (c.platformQuotas ?? []).map((q) => humanize(q.platform));
  return (
    <div className="card mb-6 space-y-3 p-4 text-sm">
      <div>
        <p className="text-xs font-medium text-muted">Requirements{platforms.length ? ` · ${platforms.join(", ")}` : ""}</p>
        <p className="text-xs text-muted">Untick one to see creators who don&apos;t meet it.</p>
      </div>
      {rules.length === 0 ? (
        <p className="text-muted">No extra requirements: every available creator on these platforms fits.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {rules.map((rule) => {
            const on = !off.includes(rule.key);
            return (
              <button
                key={rule.key}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => onToggle(rule.key)}
                className={cn("inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-left text-sm transition-colors", on ? "border-ink bg-wash" : "border-line text-muted line-through hover:bg-wash")}
              >
                <span className={cn("grid size-4 shrink-0 place-items-center rounded border", on ? "border-ink bg-ink text-on-ink" : "border-line")}>{on && <Check className="size-3" />}</span>
                {rule.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MatchCard({ m, selected, disabled, onToggle }: { m: MatchingCreator; selected: boolean; disabled: boolean; onToggle: () => void }) {
  const { creator: p, match } = m;
  return (
    <div className={cn("card flex flex-col gap-3 p-4 transition-colors", selected && "border-ink ring-1 ring-ink")}>
      <div className="flex items-start gap-3">
        <Link href={`/creators/${p.handle}`} className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={p.displayName ?? ""} src={p.avatarUrl} size={44} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{p.displayName}</span>
            <span className="block truncate text-xs text-muted">@{p.handle}</span>
          </span>
        </Link>
        {match.eligible && <PickBox selected={selected} disabled={disabled} onToggle={onToggle} name={p.displayName ?? "creator"} />}
      </div>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <Badge tone="gray">{humanize(match.platform)}</Badge>
        <span><span className="font-medium">{match.followers != null ? compact(match.followers) : "–"}</span> <span className="text-muted">followers</span></span>
        {match.engagementRate != null && <span className="text-muted">· {match.engagementRate.toFixed(1)}% engagement</span>}
      </p>
      <Tags values={p.niches.slice(0, 4)} />
      {!match.eligible && (
        <p className="flex items-start gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs">
          <TriangleAlert className="mt-px size-3.5 shrink-0 text-amber-600" /> Almost: {match.reasons[0]}
        </p>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 text-xs text-muted">
        <span className="flex min-w-0 items-center gap-1">
          {(p.city || p.country) && <MapPin className="size-3.5 shrink-0" />}
          <span className="truncate">{[p.city, p.country].filter(Boolean).join(", ")}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {m.rating != null && <span className="flex items-center gap-1"><Star className="size-3.5 fill-current text-amber-500" />{m.rating.toFixed(1)}</span>}
          {p.startingRate ? <span>From {formatMoney(p.startingRate, p.currency)}</span> : null}
        </span>
      </div>
    </div>
  );
}

function PickBox({ selected, disabled, onToggle, name }: { selected: boolean; disabled: boolean; onToggle: () => void; name: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      aria-label={`Select ${name}`}
      disabled={disabled && !selected}
      onClick={onToggle}
      className={cn("grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40", selected ? "border-ink bg-ink text-on-ink" : "border-line hover:bg-wash")}
    >
      {selected && <Check className="size-4" />}
    </button>
  );
}

function columns(picked: Record<string, MatchingCreator>, canInvite: boolean, full: boolean, toggle: (m: MatchingCreator) => void): Column<MatchingCreator>[] {
  return [
    { key: "pick", header: "", cell: (m) => (m.match.eligible ? <PickBox selected={!!picked[m.creator.id]} disabled={!canInvite || (full && !picked[m.creator.id])} onToggle={() => toggle(m)} name={m.creator.displayName ?? "creator"} /> : <span className="text-xs text-muted">Almost</span>) },
    {
      key: "creator",
      header: "Creator",
      className: "min-w-48",
      cell: (m) => (
        <Link href={`/creators/${m.creator.handle}`} className="flex items-center gap-2.5">
          <Avatar name={m.creator.displayName ?? ""} src={m.creator.avatarUrl} size={32} />
          <span className="min-w-0">
            <span className="block max-w-56 truncate font-medium hover:underline">{m.creator.displayName}</span>
            <span className="block truncate text-xs text-muted">{m.match.eligible ? `@${m.creator.handle}` : m.match.reasons[0]}</span>
          </span>
        </Link>
      ),
    },
    { key: "platform", header: "Platform", cell: (m) => humanize(m.match.platform) },
    { key: "followers", header: "Followers", align: "right", cell: (m) => (m.match.followers != null ? compact(m.match.followers) : "–") },
    { key: "engagement", header: "Engagement", align: "right", cell: (m) => (m.match.engagementRate != null ? `${m.match.engagementRate.toFixed(1)}%` : "–") },
    { key: "rating", header: "Rating", align: "right", cell: (m) => (m.rating != null ? m.rating.toFixed(1) : "–") },
    { key: "rate", header: "From", align: "right", cell: (m) => (m.creator.startingRate ? formatMoney(m.creator.startingRate, m.creator.currency) : "–") },
  ];
}

/** Sends the invitations for everyone picked: one rate per creator, one shared message. */
function InviteMany({ campaign: c, chosen, onClose, onSent }: { campaign: Campaign; chosen: MatchingCreator[]; onClose: () => void; onSent: () => void }) {
  const [rates, setRates] = useState<Record<string, string>>(() => Object.fromEntries(chosen.map((m) => [m.creator.id, String(c.budgetMinPerCreator)])));
  const [message, setMessage] = useState("");
  const send = useAction(
    () =>
      api(`/campaigns/${c.id}/invitations`, {
        method: "POST",
        body: { invitations: chosen.map((m) => ({ creatorId: m.creator.id, targetPlatform: m.match.platform, offeredRate: Number(rates[m.creator.id]), message: message.trim() || undefined })) },
        idempotencyKey: key.current,
      }),
    { invalidate: [`/campaigns/${c.id}`], success: `${chosen.length} invitation${chosen.length === 1 ? "" : "s"} sent`, onSuccess: onSent },
  );
  const key = { current: newIdempotencyKey() };
  const f = fieldErrors(send.error);
  const ready = chosen.every((m) => (rates[m.creator.id] ?? "").trim() !== "");

  return (
    <Modal
      open
      onClose={onClose}
      tone="success"
      title={`Invite ${chosen.length} creator${chosen.length === 1 ? "" : "s"}`}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={send.isPending} disabled={!ready} onClick={() => send.mutate(undefined)}><Send className="size-4" /> Send {chosen.length === 1 ? "invitation" : "invitations"}</Button></>}
    >
      <div className="space-y-4">
        <p className="text-sm text-muted">For {c.title}. Each creator is offered the rate below, per {c.currency} amount, and can accept or decline.</p>
        <div className="space-y-3">
          {chosen.map((m) => (
            <div key={m.creator.id} className="flex items-end gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2.5 pb-2">
                <Avatar name={m.creator.displayName ?? ""} src={m.creator.avatarUrl} size={32} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{m.creator.displayName}</span>
                  <span className="block text-xs text-muted">{humanize(m.match.platform)}</span>
                </span>
              </div>
              <BudgetField className="w-36 shrink-0" label="Rate" currency={c.currency} required value={rates[m.creator.id] ?? ""} onChange={(v) => setRates((r) => ({ ...r, [m.creator.id]: v }))} />
            </div>
          ))}
        </div>
        <TextAreaField label="Message to all (optional)" rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} error={f.message} />
      </div>
    </Modal>
  );
}
