"use client";

import { useState } from "react";
import { useTab } from "@/lib/tabs";
import { Heart } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { BrandCard, CampaignCard } from "@/components/app/common";
import { Button, Empty, PageHeader, Pagination, QueryState, Switch } from "@/components/ui";
import { api } from "@/lib/api";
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
  const [page, setPage] = useState(1);
  const query = useApi<Paged<Campaign>>("/following/feed", { page, limit: 12 });
  return (
    <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="Nothing new" text="Follow brands to see their open campaigns here." icon={<Heart className="size-5" />} />}>
      {(d) => (<><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{d.items.map((c) => <CampaignCard key={c.id} campaign={c} />)}</div><Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} /></>)}
    </QueryState>
  );
}

function Mine() {
  const [page, setPage] = useState(1);
  const query = useApi<Paged<FollowItem>>("/following/mine", { page, limit: 12 });
  const mute = useAction((v: { id: string; on: boolean }) => api(`/follow/${v.id}`, { method: "PATCH", body: { notifyNewCampaigns: v.on } }), { invalidate: ["/following"] });
  const unfollow = useAction((id: string) => api(`/follow/${id}`, { method: "DELETE" }), { invalidate: ["/following", "/brands"], success: "Unfollowed" });
  return (
    <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="You aren't following anyone" icon={<Heart className="size-5" />} />}>
      {(d) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {d.items.map((f) => (
              <div key={f.brand.id} className="space-y-2">
                <BrandCard brand={f.brand} action={<Button size="sm" variant="ghost" onClick={() => unfollow.mutate(f.brand.id)}>Unfollow</Button>} />
                <div className="card px-4 py-2.5"><Switch label={`Alerts · ${f.openCampaignsCount} open`} checked={f.notifyNewCampaigns} onChange={(on) => mute.mutate({ id: f.brand.id, on })} /></div>
              </div>
            ))}
          </div>
          <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
        </>
      )}
    </QueryState>
  );
}

function Suggestions() {
  const query = useApi<{ items: Suggestion[] }>("/following/suggestions", { limit: 12 });
  const follow = useAction((id: string) => api("/follow", { method: "POST", body: { brandId: id } }), { invalidate: ["/following"], success: "Following" });
  return (
    <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No suggestions yet" text="Add niches and platforms to your profile to get matches." />}>
      {(d) => (<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{d.items.map((s) => <BrandCard key={s.brand.id} brand={s.brand} action={<Button size="sm" onClick={() => follow.mutate(s.brand.id)}>Follow</Button>} />)}</div>)}
    </QueryState>
  );
}
