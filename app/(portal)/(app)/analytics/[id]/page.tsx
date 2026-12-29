"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ExternalLink, Lock } from "lucide-react";
import { ChartCard, ChartEmpty, HBars, LineChart } from "@/components/app/charts";
import { NextUpdate, PostThumb } from "@/components/app/posts";
import { Badge, Card, PageHeader, QueryState, SectionTitle, StatusBadge } from "@/components/ui";
import { compact, formatDate, formatDateTime, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { TrackedPost } from "@/lib/types";

const METRICS = ["views", "reach", "impressions", "likes", "comments", "shares", "saves"] as const;

const seconds = (s: number) => (s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);

/** Platform extras worth showing; other keys are fetch diagnostics. */
const EXTRAS: Record<string, { label: string; format: (n: number) => string }> = {
  estimatedMinutesWatched: { label: "Minutes watched", format: compact },
  averageViewDurationSeconds: { label: "Average view duration", format: seconds },
  averageViewPercentage: { label: "Average watched", format: (n) => `${Math.round(n)}%` },
  subscribersGained: { label: "Subscribers gained", format: compact },
  totalInteractions: { label: "Total interactions", format: compact },
  avgWatchTimeMs: { label: "Average watch time", format: (n) => seconds(n / 1000) },
  totalWatchTimeMs: { label: "Total watch time", format: (n) => seconds(n / 1000) },
  videoViews: { label: "Video views", format: compact },
};

const DIMENSIONS: Record<string, string> = { AGE_GENDER: "Age and gender", COUNTRY: "Countries", CITY: "Cities", TRAFFIC_SOURCE: "Traffic sources", DEVICE: "Devices" };

/** `female:25-34` -> `Female 25-34`, `YT_SEARCH` -> `Yt search`; country codes and city names stay as sent. */
const audienceLabel = (dimension: string, key: string) =>
  dimension === "COUNTRY" || dimension === "CITY" ? key : (key.charAt(0).toUpperCase() + key.slice(1).toLowerCase()).replace(":", " ").replace(/_/g, " ");

type Point = { capturedAt: string } & TrackedPost["metrics"];
type Dimension = { dimension: string; scope: "POST" | "ACCOUNT"; entries: { key: string; percentage: number }[]; unavailableReason: string | null };

export default function PostAnalyticsPage() {
  const { id } = useParams<{ id: string }>();
  const post = useApi<{ post: TrackedPost }>(`/analytics/posts/${id}`, undefined, { refetchInterval: 60_000 });
  return (
    <>
      <QueryState query={post}>{({ post: p }) => <Detail post={p} />}</QueryState>
    </>
  );
}

function Detail({ post: p }: { post: TrackedPost }) {
  const extras = Object.entries(EXTRAS).flatMap(([key, e]) => {
    const value = p.extra?.[key];
    return typeof value === "number" ? [{ key, label: e.label, value: e.format(value) }] : [];
  });
  return (
    <>
      <PageHeader
        title={p.title ?? p.deliverableTitle}
        subtitle={`${p.campaignTitle} · ${humanize(p.platform)}`}
        actions={<a href={p.postUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">Open post <ExternalLink className="size-4" /></a>}
      />
      <div className="space-y-6">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <Card className="!p-3">
            <a href={p.postUrl} target="_blank" rel="noopener noreferrer" aria-label="Open post">
              <PostThumb src={p.thumbnailUrl} fit="contain" className="aspect-video w-full lg:aspect-square" />
            </a>
          </Card>
          <Card className="space-y-3 !p-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={p.status} />
              {p.needsReconnect && <Badge tone="amber">Creator needs to reconnect their account</Badge>}
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <Fact label="Published">{formatDate(p.publishedAt)}</Fact>
              <Fact label="Tracked until">{formatDate(p.trackUntil)}</Fact>
              <Fact label="Last updated">{p.lastFetchedAt ? formatDateTime(p.lastFetchedAt) : "Not yet"}</Fact>
              <Fact label="Updates"><NextUpdate post={p} /></Fact>
            </dl>
          </Card>
        </div>

        <section>
          <SectionTitle>Performance</SectionTitle>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {METRICS.map((m) => <Stat key={m} label={humanize(m)} value={compact(p.metrics[m])} />)}
          </div>
          <p className="mt-2 text-xs text-muted">A dash means {humanize(p.platform)} does not report that number for this post.</p>
        </section>

        {(extras.length > 0 || p.locked?.extra) && (
          <section>
            <SectionTitle>Watch time and engagement</SectionTitle>
            {p.locked?.extra ? <Locked plan={p.locked.extra} /> : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {extras.map((e) => <Stat key={e.key} label={e.label} value={e.value} />)}
              </div>
            )}
          </section>
        )}

        {p.locked?.timeseries ? <Locked plan={p.locked.timeseries} what="Growth over time" /> : <Trend id={p.id} />}
        {p.locked?.audience ? <Locked plan={p.locked.audience} what="Audience breakdown" /> : <Audience id={p.id} />}
      </div>
    </>
  );
}

function Trend({ id }: { id: string }) {
  const series = useApi<{ points: Point[] }>(`/analytics/posts/${id}/timeseries`, undefined, { staleTime: 0, refetchInterval: 60_000 });
  return (
    <QueryState query={series}>
      {({ points }) => (
        <div className="grid gap-4 lg:grid-cols-2">
          <Chart title="Views over time" metric="views" color="var(--chart-1)" points={points} />
          <Chart title="Likes over time" metric="likes" color="var(--chart-2)" points={points} />
        </div>
      )}
    </QueryState>
  );
}

function Chart({ title, metric, color, points }: { title: string; metric: "views" | "likes"; color: string; points: Point[] }) {
  const known = points.filter((x) => x[metric] != null);
  return (
    <ChartCard title={title}>
      {known.length > 1
        ? <LineChart labels={known.map((x) => formatDateTime(x.capturedAt))} series={[{ name: humanize(metric), color, values: known.map((x) => x[metric]!) }]} format={compact} />
        : <ChartEmpty text="Appears after a couple of updates." />}
    </ChartCard>
  );
}

function Audience({ id }: { id: string }) {
  const audience = useApi<{ dimensions: Dimension[] }>(`/analytics/posts/${id}/audience`, undefined, { staleTime: 0, refetchInterval: 60_000 });
  return (
    <section>
      <SectionTitle>Audience</SectionTitle>
      <QueryState query={audience}>
        {({ dimensions }) => dimensions.length === 0 ? <ChartEmpty text="Audience data has not arrived yet." /> : (
          <div className="grid gap-4 md:grid-cols-2">
            {dimensions.map((d) => (
              <ChartCard key={d.dimension} title={DIMENSIONS[d.dimension] ?? humanize(d.dimension)} subtitle={d.scope === "ACCOUNT" ? "The creator's whole audience, not just this post" : "Viewers of this post"}>
                {d.entries.length
                  ? <HBars rows={d.entries.slice(0, 8).map((e) => ({ label: audienceLabel(d.dimension, e.key), value: e.percentage }))} format={(n) => `${n.toFixed(1)}%`} />
                  : <ChartEmpty text={d.unavailableReason ?? "No data."} />}
              </ChartCard>
            ))}
          </div>
        )}
      </QueryState>
    </section>
  );
}

function Locked({ plan, what }: { plan: string; what?: string }) {
  return (
    <Card className="flex items-center gap-3 !p-4 text-sm text-muted">
      <Lock className="size-5 shrink-0" />
      <p>{what ? `${what} is` : "These numbers are"} part of the {humanize(plan)} analytics plan. <Link href="/billing" className="font-medium text-ink underline">See plans</Link></p>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <Card className="!p-3"><p className="h-display text-xl">{value}</p><p className="text-xs text-muted">{label}</p></Card>;
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted">{label}</dt><dd className="font-medium">{children}</dd></div>;
}
