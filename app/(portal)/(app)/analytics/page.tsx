"use client";

import { useState } from "react";
import { BarChart3, ExternalLink, RefreshCw } from "lucide-react";
import { Badge, Button, Card, Empty, ErrorBox, Modal, PageHeader, Pagination, QueryState, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { compact, formatDateTime, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Paged, TrackedPost } from "@/lib/types";

const METRICS = ["views", "likes", "comments", "shares", "saves", "reach"] as const;

export default function AnalyticsPage() {
  const { role } = useAuth();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<TrackedPost | null>(null);
  const query = useApi<Paged<TrackedPost>>("/analytics/posts", { page, limit: 12 }, { keep: true });
  return (
    <>
      <PageHeader title="Analytics" subtitle={role === "BRAND" ? "How the posts from your campaigns are performing." : "How your posts are performing. Add live links from each approved deliverable."} />
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No tracked posts yet" text="After a deliverable is approved, the creator adds the live post link and tracking starts." icon={<BarChart3 className="size-5" />} />}>
        {(d) => (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {d.items.map((p) => (
                <Card key={p.id} className="space-y-3 !p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0"><p className="truncate font-medium">{p.title ?? p.deliverableTitle}</p><p className="truncate text-xs text-muted">{p.campaignTitle} · {humanize(p.platform)}</p></div>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {METRICS.slice(0, 3).map((m) => <div key={m} className="rounded-lg bg-wash py-2"><p className="h-display text-lg">{compact(p.metrics[m])}</p><p className="text-[11px] text-muted">{humanize(m)}</p></div>)}
                  </div>
                  {p.needsReconnect && <Badge tone="amber">Creator needs to reconnect their account</Badge>}
                  <div className="flex gap-2"><Button size="sm" variant="ghost" onClick={() => setOpen(p)}>Details</Button><a href={p.postUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-3 !py-1.5 !text-xs">Open post <ExternalLink className="size-3" /></a></div>
                </Card>
              ))}
            </div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      {open && <Detail postId={open.id} onClose={() => setOpen(null)} />}
    </>
  );
}

type Point = { capturedAt: string; views: number | null };

function Detail({ postId, onClose }: { postId: string; onClose: () => void }) {
  const post = useApi<{ post: TrackedPost }>(`/analytics/posts/${postId}`);
  const series = useApi<{ points: Point[] }>(`/analytics/posts/${postId}/timeseries`, undefined, { staleTime: 0 });
  const refresh = useAction(() => api(`/analytics/posts/${postId}/refresh`, { method: "POST" }), { invalidate: ["/analytics"], success: "Numbers refreshed" });
  const points = (series.data?.points ?? []).filter((x) => x.views != null);

  return (
    <Modal open onClose={onClose} wide title="Post details" footer={<Button variant="ghost" loading={refresh.isPending} onClick={() => refresh.mutate(undefined)}><RefreshCw className="size-3.5" /> Refresh now</Button>}>
      <QueryState query={post}>
        {({ post: x }) => (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {METRICS.map((m) => <div key={m} className="rounded-lg bg-wash p-3"><p className="h-display text-xl">{compact(x.metrics[m])}</p><p className="text-xs text-muted">{humanize(m)}</p></div>)}
            </div>
            <p className="text-xs text-muted">Last updated {x.lastFetchedAt ? formatDateTime(x.lastFetchedAt) : "not yet"}</p>
            {series.error ? <ErrorBox error={series.error} /> : points.length > 1 ? <Spark points={points} /> : <p className="text-sm text-muted">The views chart appears after a couple of updates.</p>}
          </div>
        )}
      </QueryState>
    </Modal>
  );
}

function Spark({ points }: { points: Point[] }) {
  const w = 560, h = 140, pad = 6;
  const max = Math.max(...points.map((p) => p.views ?? 0), 1);
  const x = (i: number) => pad + (i / (points.length - 1)) * (w - pad * 2);
  const y = (v: number) => h - pad - (v / max) * (h - pad * 2);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.views ?? 0).toFixed(1)}`).join(" ");
  return (
    <div>
      <p className="mb-1 text-xs font-medium">Views over time</p>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Views over time" className="w-full text-pop">
        <path d={`${d} L${x(points.length - 1)},${h - pad} L${x(0)},${h - pad} Z`} fill="currentColor" opacity="0.12" />
        <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <div className="flex justify-between text-[11px] text-muted"><span>{formatDateTime(points[0]!.capturedAt)}</span><span>{formatDateTime(points.at(-1)!.capturedAt)}</span></div>
    </div>
  );
}
