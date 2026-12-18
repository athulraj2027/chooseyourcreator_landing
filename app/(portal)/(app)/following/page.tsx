"use client";

import { useState } from "react";
import { useTab } from "@/lib/tabs";
import { Heart } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { brandColumns, campaignColumns } from "@/components/app/columns";
import { BrandCard, CampaignCard } from "@/components/app/common";
import { DataView, ViewBar, useViewMode } from "@/components/app/dataview";
import { Button, ConfirmButton, Empty, PageHeader, Pagination, QueryState, Switch } from "@/components/ui";
import { api } from "@/lib/api";
import { humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { BrandProfile, Campaign, Paged } from "@/lib/types";

type Tab = "feed" | "following" | "suggestions";
type FollowItem = { brand: BrandProfile; notifyNewCampaigns: boolean; openCampaignsCount: number };
type Suggestion = { brand: BrandProfile; matchedNiches: string[]; matchedPlatforms: string[] };

export default function FollowingPage() {
  const tab = useTab<Tab>(["feed", "following", "suggestions"], "feed");
  return (
    <RoleGate role="CREATOR">
      <PageHeader title={{ feed: "Feed", following: "Brands I follow", suggestions: "Suggestions" }[tab]} subtitle={{ feed: "New campaigns from brands you follow.", following: "Brands you follow.", suggestions: "Brands that match your niches and platforms." }[tab]} />
      {tab === "feed" && <Feed />}
      {tab === "following" && <Mine />}
      {tab === "suggestions" && <Suggestions />}
    </RoleGate>
  );
}

function Feed() {
  const [view, setView] = useViewMode("following-feed");
  const [page, setPage] = useState(1);
  const query = useApi<Paged<Campaign>>("/following/feed", { page, limit: 12 });
  return (
    <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="Nothing new" text="Follow brands to see their open campaigns here." icon={<Heart className="size-5" />} />}>
      {(d) => (<><ViewBar mode={view} onMode={setView}>{d.pagination.total} campaign{d.pagination.total === 1 ? "" : "s"}</ViewBar><DataView items={d.items} mode={view} getKey={(c) => c.id} renderCard={(c) => <CampaignCard campaign={c} />} columns={campaignColumns()} rowHref={(c) => `/campaigns/${c.id}`} /><Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} /></>)}
    </QueryState>
  );
}

function Mine() {
  const [view, setView] = useViewMode("following-mine");
  const [page, setPage] = useState(1);
  const query = useApi<Paged<FollowItem>>("/following/mine", { page, limit: 12 });
  const mute = useAction((v: { id: string; on: boolean }) => api(`/follow/${v.id}`, { method: "PATCH", body: { notifyNewCampaigns: v.on } }), { invalidate: ["/following"] });
  const unfollow = useAction((id: string) => api(`/follow/${id}`, { method: "DELETE" }), { invalidate: ["/following", "/brands"], success: "Unfollowed" });
  return (
    <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="You aren't following anyone" icon={<Heart className="size-5" />} />}>
      {(d) => (
        <>
          <ViewBar mode={view} onMode={setView}>{d.pagination.total} brand{d.pagination.total === 1 ? "" : "s"}</ViewBar>
          <DataView
            items={d.items}
            mode={view}
            getKey={(f) => f.brand.id}
            renderCard={(f) => (
              <div className="space-y-2">
                <BrandCard brand={f.brand} action={<ConfirmButton size="sm" variant="ghost" onConfirm={() => unfollow.mutate(f.brand.id)} confirm={{ title: `Unfollow ${f.brand.companyName}?`, text: "You will stop getting alerts about their new campaigns.", confirmLabel: "Unfollow" }}>Unfollow</ConfirmButton>} />
                <div className="card px-4 py-2.5"><Switch label={`Alerts · ${f.openCampaignsCount} open`} checked={f.notifyNewCampaigns} onChange={(on) => mute.mutate({ id: f.brand.id, on })} /></div>
              </div>
            )}
            columns={[
              ...brandColumns().slice(0, 2).map((c) => ({ ...c, cell: (f: FollowItem) => c.cell(f.brand) })),
              { key: "open", header: "Open campaigns", align: "right" as const, cell: (f: FollowItem) => f.openCampaignsCount },
              { key: "alerts", header: "Alerts", cell: (f: FollowItem) => <Switch label="" checked={f.notifyNewCampaigns} onChange={(on) => mute.mutate({ id: f.brand.id, on })} /> },
              { key: "act", header: "", align: "right" as const, cell: (f: FollowItem) => <ConfirmButton size="sm" variant="ghost" onConfirm={() => unfollow.mutate(f.brand.id)} confirm={{ title: `Unfollow ${f.brand.companyName}?`, text: "You will stop getting alerts about their new campaigns.", confirmLabel: "Unfollow" }}>Unfollow</ConfirmButton> },
            ]}
          />
          <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
        </>
      )}
    </QueryState>
  );
}

function Suggestions() {
  const [view, setView] = useViewMode("following-suggestions");
  const query = useApi<{ items: Suggestion[] }>("/following/suggestions", { limit: 12 });
  const follow = useAction((id: string) => api("/follow", { method: "POST", body: { brandId: id } }), { invalidate: ["/following"], success: "Following" });
  return (
    <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No suggestions yet" text="Add niches and platforms to your profile to get matches." />}>
      {(d) => (
        <>
          <ViewBar mode={view} onMode={setView}>{d.items.length} suggestion{d.items.length === 1 ? "" : "s"}</ViewBar>
          <DataView
            items={d.items}
            mode={view}
            getKey={(s) => s.brand.id}
            renderCard={(s) => <BrandCard brand={s.brand} action={<Button size="sm" onClick={() => follow.mutate(s.brand.id)}>Follow</Button>} />}
            columns={[
              ...brandColumns().slice(0, 2).map((c) => ({ ...c, cell: (s: Suggestion) => c.cell(s.brand) })),
              { key: "match", header: "Matches", cell: (s: Suggestion) => <span className="block max-w-56 truncate text-muted">{[...s.matchedNiches, ...s.matchedPlatforms].map(humanize).join(", ") || "–"}</span> },
              { key: "act", header: "", align: "right" as const, cell: (s: Suggestion) => <Button size="sm" onClick={() => follow.mutate(s.brand.id)}>Follow</Button> },
            ]}
          />
        </>
      )}
    </QueryState>
  );
}
