"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Briefcase, CalendarDays, Clock, ExternalLink, MapPin, RefreshCcw, Star, ThumbsUp } from "lucide-react";
import { Kpi } from "@/components/app/charts";
import { PlatformBadges } from "@/components/app/common";
import { InviteModal } from "@/components/app/InviteModal";
import { PublicReviews } from "@/components/app/reviews";
import { Avatar, Badge, Button, Card, DefinitionList, QueryState, SectionTitle, Tags } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { compact, formatDate, formatMoney, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { CreatorInsights, CreatorProfile } from "@/lib/types";

export default function CreatorProfilePage() {
  const { handle } = useParams<{ handle: string }>();
  const { role } = useAuth();
  const [inviting, setInviting] = useState(false);
  const query = useApi<{ profile: CreatorProfile }>(`/creators/${handle}`);
  const insights = useApi<{ insights: CreatorInsights }>(`/creators/${handle}/insights`, undefined, { enabled: role === "BRAND" });

  return (
    <QueryState query={query}>
      {({ profile: p }) => (
        <div className="space-y-6">
          <Card className="flex flex-wrap items-start gap-3 !p-4 sm:gap-5 sm:!p-5">
            <Avatar name={p.displayName} src={p.avatarUrl} size={64} className="sm:!size-20" />
            <div className="min-w-0 flex-1 space-y-2">
              <h1 className="h-display break-words text-2xl sm:text-3xl">{p.displayName}</h1>
              <p className="truncate text-sm text-muted">@{p.handle}</p>
              {(p.city || p.country) && <p className="flex items-center gap-1 text-sm text-muted"><MapPin className="size-4" />{[p.city, p.country].filter(Boolean).join(", ")}</p>}
              <div className="flex flex-wrap items-center gap-2">
                <PlatformBadges platforms={p.platforms} />
                {p.isAvailable ? <Badge tone="green">Available</Badge> : <Badge>Busy</Badge>}
                {!p.openToOffers && <Badge>Not taking offers</Badge>}
              </div>
            </div>
            {role === "BRAND" && <div className="w-full sm:ml-auto sm:w-auto"><Button className="min-h-11 w-full sm:w-auto" onClick={() => setInviting(true)}>Invite to a campaign</Button></div>}
          </Card>
          {role === "BRAND" && insights.data && <Insights data={insights.data.insights} />}
          {p.bio && <Card className="!p-4 sm:!p-5"><p className="whitespace-pre-wrap text-sm leading-6">{p.bio}</p></Card>}
          <Card className="space-y-3 !p-4 sm:!p-5">
            <DefinitionList items={[
              ["Starting rate", p.startingRate ? formatMoney(p.startingRate, p.currency) : "On request"],
              ["Languages", p.languages.join(", ")],
              ["Formats", p.formats.join(", ")],
              ["Niches", <Tags key="n" values={p.niches} />],
            ]} />
          </Card>
          <PublicReviews kind="creators" id={p.id} />
          {inviting && <InviteModal creator={p} onClose={() => setInviting(false)} />}
        </div>
      )}
    </QueryState>
  );
}

/** Numbers a brand wants before inviting: how the creator has worked so far, and their real accounts. */
function Insights({ data: d }: { data: CreatorInsights }) {
  const t = d.trackRecord;
  const fresh = t.completedCollaborations === 0 && !d.rating;
  return (
    <>
      <section className="space-y-3">
        <SectionTitle>Track record</SectionTitle>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Rating" value={d.rating ? `${d.rating.average.toFixed(1)} / 5` : "No reviews"} hint={d.rating ? `${d.rating.total} review${d.rating.total === 1 ? "" : "s"} · ${d.rating.wouldWorkAgainPct}% would work again` : undefined} icon={<Star className="size-4" />} color="var(--chart-3)" />
          <Kpi label="Completed collaborations" value={t.completedCollaborations} hint={t.brandsWorkedWith ? `with ${t.brandsWorkedWith} brand${t.brandsWorkedWith === 1 ? "" : "s"}` : undefined} icon={<Briefcase className="size-4" />} color="var(--chart-1)" />
          <Kpi label="Delivered on time" value={t.onTimePct === null ? "–" : `${t.onTimePct}%`} hint={t.deliverablesApproved ? `${t.deliverablesApproved} approved` : undefined} icon={<Clock className="size-4" />} color="var(--chart-2)" />
          <Kpi label="Needed changes" value={t.changesRequestedPct === null ? "–" : `${t.changesRequestedPct}%`} hint="of reviewed deliverables" icon={<RefreshCcw className="size-4" />} color="var(--chart-5)" />
        </div>
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <CalendarDays className="size-3.5" /> On the platform since {formatDate(t.memberSince)}
          {fresh && <span className="inline-flex items-center gap-1">· <ThumbsUp className="size-3.5" /> New here: no finished work yet</span>}
        </p>
      </section>
      <section className="space-y-3">
        <SectionTitle>Social accounts</SectionTitle>
        {d.accounts.length === 0 ? (
          <Card><p className="text-sm text-muted">No connected accounts yet.</p></Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {d.accounts.map((a) => (
              <div key={`${a.platform}-${a.handle}`} className="card flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
                <div className="min-w-32 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium">{humanize(a.platform)}{a.isPrimary && <Badge tone="blue">Main</Badge>}</p>
                  <p className="truncate text-xs text-muted">{a.handle ? `@${a.handle.replace(/^@/, "")}` : a.displayName ?? ""}</p>
                </div>
                <div className="text-right">
                  <p className="h-display text-lg leading-none">{a.followers != null ? compact(a.followers) : "–"}</p>
                  <p className="mt-1 text-xs text-muted">{a.engagementRate != null ? `${a.engagementRate.toFixed(1)}% engagement` : "followers"}</p>
                </div>
                {a.profileUrl && (
                  <a href={a.profileUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${humanize(a.platform)} profile`} className="grid size-10 shrink-0 place-items-center rounded-lg border border-line text-muted hover:text-ink">
                    <ExternalLink className="size-4" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
