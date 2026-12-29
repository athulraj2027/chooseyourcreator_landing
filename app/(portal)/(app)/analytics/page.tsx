"use client";

import Link from "next/link";
import { useState } from "react";
import { Activity, BarChart3, Megaphone, Share2 } from "lucide-react";
import { DataView, ViewBar, useViewMode, type Column } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { NextUpdate, PostThumb } from "@/components/app/posts";
import { Badge, Card, Empty, PageHeader, Pagination, QueryState, StatusBadge } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { compact, humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { useApi } from "@/lib/query";
import type { Campaign, Paged, TrackedPost } from "@/lib/types";

const name = (p: TrackedPost) => p.title ?? p.deliverableTitle;

const columns: Column<TrackedPost>[] = [
  {
    key: "post",
    header: "Post",
    className: "min-w-64",
    cell: (p) => (
      <Link href={`/analytics/${p.id}`} className="flex items-center gap-2.5">
        <PostThumb src={p.thumbnailUrl} className="size-12 shrink-0" />
        <span className="min-w-0">
          <span className="block max-w-56 truncate font-medium hover:underline">{name(p)}</span>
          <span className="block max-w-56 truncate text-xs text-muted">{p.campaignTitle} · {humanize(p.platform)}</span>
        </span>
      </Link>
    ),
  },
  { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
  ...(["views", "likes", "comments", "shares", "saves", "reach"] as const).map((m): Column<TrackedPost> => ({ key: m, header: humanize(m), align: "right", cell: (p) => compact(p.metrics[m]) })),
  { key: "next", header: "Updates", cell: (p) => <span className="whitespace-nowrap text-muted"><NextUpdate post={p} /></span> },
];

export default function AnalyticsPage() {
  const { role } = useAuth();
  const { options } = useMeta();
  const [mode, setMode] = useViewMode("analytics");
  const [page, setPage] = useState(1);
  const [platform, setPlatform] = useState("");
  const [status, setStatus] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [sort, setSort] = useState("newest");
  const campaigns = useApi<Paged<Campaign>>("/campaigns/mine", { limit: 100 }, { enabled: role === "BRAND" });
  const active = [platform, status, campaignId, sort !== "newest"].filter(Boolean).length;
  const query = useApi<Paged<TrackedPost>>("/analytics/posts", { platform, status, campaignId, sort, page, limit: 12 }, { keep: true, refetchInterval: 60_000 });
  return (
    <>
      <PageHeader title="Analytics" subtitle={role === "BRAND" ? "How the posts from your campaigns are performing." : "How your posts are performing. Add live links from each approved deliverable."} />
      <FilterPanel active={active} onClear={() => { setPlatform(""); setStatus(""); setCampaignId(""); setSort("newest"); setPage(1); }}>
        <div className={role === "BRAND" ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-4" : "grid gap-3 sm:grid-cols-3"}>
          {role === "BRAND" && <FilterSelect label="Campaign" icon={<Megaphone className="size-4" />} value={campaignId} allLabel="All campaigns" options={(campaigns.data?.items ?? []).map((c) => ({ value: c.id, label: c.title }))} onChange={(v) => { setCampaignId(v); setPage(1); }} />}
          <FilterSelect label="Platform" icon={<Share2 className="size-4" />} value={platform} allLabel="All platforms" options={options("platforms")} onChange={(v) => { setPlatform(v); setPage(1); }} />
          <FilterSelect label="Tracking" icon={<Activity className="size-4" />} value={status} allLabel="Any status" options={["ACTIVE", "PAUSED_AUTH", "COMPLETED", "REMOVED", "STOPPED"].map((s) => ({ value: s, label: humanize(s) }))} onChange={(v) => { setStatus(v); setPage(1); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={[{ value: "newest", label: "Newest" }, { value: "views_desc", label: "Most views" }, { value: "likes_desc", label: "Most likes" }]} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title={active ? "No posts match" : "No tracked posts yet"} text={active ? "Try removing a filter." : "After a deliverable is approved, the creator adds the live post and tracking starts."} icon={<BarChart3 className="size-5" />} />}>
        {(d) => (
          <>
            <ViewBar mode={mode} onMode={setMode}>{d.pagination.total} post{d.pagination.total === 1 ? "" : "s"}</ViewBar>
            <DataView
              items={d.items}
              mode={mode}
              getKey={(p) => p.id}
              columns={columns}
              rowHref={(p) => `/analytics/${p.id}`}
              renderCard={(p) => (
                <Link href={`/analytics/${p.id}`} className="block min-w-0">
                  <Card className="h-full space-y-3 !p-4">
                    <PostThumb src={p.thumbnailUrl} className="aspect-video w-full" />
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0"><p className="truncate font-medium">{name(p)}</p><p className="truncate text-xs text-muted">{p.campaignTitle} · {humanize(p.platform)}</p></div>
                      <StatusBadge status={p.status} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      {(["views", "likes", "comments"] as const).map((m) => <div key={m} className="rounded-lg bg-wash py-2"><p className="h-display text-lg">{compact(p.metrics[m])}</p><p className="text-[11px] text-muted">{humanize(m)}</p></div>)}
                    </div>
                    {p.needsReconnect && <Badge tone="amber">Creator needs to reconnect their account</Badge>}
                    <p className="text-xs text-muted"><NextUpdate post={p} /></p>
                  </Card>
                </Link>
              )}
            />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
