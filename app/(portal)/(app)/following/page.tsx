"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, Settings2 } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { CampaignCard } from "@/components/app/common";
import { Avatar, Button, ConfirmButton, Empty, Modal, PageHeader, Pagination, QueryState, SectionTitle, Skeleton, Switch } from "@/components/ui";
import { api } from "@/lib/api";
import { humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { BrandProfile, Campaign, Paged } from "@/lib/types";

type FollowItem = { brand: BrandProfile; notifyNewCampaigns: boolean; openCampaignsCount: number };
type Suggestion = { brand: BrandProfile; matchedNiches: string[]; matchedPlatforms: string[] };

/**
 * One page, like a social app: the feed is the page. Brands you follow sit in a row on top (tap one to open it,
 * "Manage" for alerts and unfollowing) and suggested brands in a row above the feed.
 */
export default function FeedPage() {
  return (
    <RoleGate role="CREATOR">
      <PageHeader title="Feed" subtitle="Follow the brands you'd love to work with and their new campaigns land here the moment they go live, so you can apply before the crowd does." />
      <div className="space-y-6">
        <FollowedRow />
        <SuggestionsRow />
        <Feed />
      </div>
    </RoleGate>
  );
}

function FollowedRow() {
  const [manage, setManage] = useState(false);
  const query = useApi<Paged<FollowItem>>("/following/mine", { page: 1, limit: 30 });
  const items = query.data?.items ?? [];
  if (query.isLoading) return <Skeleton className="h-20 w-full" />;
  if (items.length === 0) {
    return (
      <section className="rounded-xl border border-line bg-pop-soft p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-pop text-white"><Heart className="size-5" /></span>
          <div>
            <h2 className="h-display text-base font-semibold">Never miss a campaign</h2>
            <p className="mt-1 text-sm text-muted">Follow the brands you'd love to work with and their new campaigns land right here the moment they go live, so you can apply before the crowd does. We'll also let you know with a notification, and you can switch alerts off for any brand whenever you like.</p>
            <p className="mt-2 text-sm text-muted">Not sure where to start? Pick a few from the suggestions below, or browse all <Link href="/brands" className="font-medium text-ink underline">brands</Link>.</p>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section>
      <SectionTitle actions={<button type="button" onClick={() => setManage(true)} className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted hover:bg-wash hover:text-ink"><Settings2 className="size-4" />Manage</button>}>Following</SectionTitle>
      <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-1">
        {items.map((f) => (
          <Link key={f.brand.id} href={`/brands/${f.brand.handle}`} className="flex w-16 shrink-0 flex-col items-center gap-1.5 text-center">
            <span className="rounded-full p-0.5 ring-2 ring-pop"><Avatar name={f.brand.companyName} src={f.brand.logoUrl} size={52} /></span>
            <span className="w-full truncate text-xs">{f.brand.companyName}</span>
          </Link>
        ))}
      </div>
      <Manage open={manage} onClose={() => setManage(false)} items={items} />
    </section>
  );
}

function Manage({ open, onClose, items }: { open: boolean; onClose: () => void; items: FollowItem[] }) {
  const mute = useAction((v: { id: string; on: boolean }) => api(`/follow/${v.id}`, { method: "PATCH", body: { notifyNewCampaigns: v.on } }), { invalidate: ["/following"], silent: true });
  const unfollow = useAction((id: string) => api(`/follow/${id}`, { method: "DELETE" }), { invalidate: ["/following", "/brands"], success: "Unfollowed" });
  return (
    <Modal open={open} onClose={onClose} title="Brands you follow">
      <div className="-my-2 divide-y divide-line">
        {items.map((f) => (
          <div key={f.brand.id} className="flex flex-wrap items-center gap-3 py-3">
            <Avatar name={f.brand.companyName} src={f.brand.logoUrl} size={40} />
            <div className="min-w-0 flex-1">
              <Link href={`/brands/${f.brand.handle}`} className="block truncate text-sm font-medium hover:underline">{f.brand.companyName}</Link>
              <p className="text-xs text-muted">{f.openCampaignsCount} open campaign{f.openCampaignsCount === 1 ? "" : "s"}</p>
            </div>
            <Switch label="Alerts" checked={f.notifyNewCampaigns} onChange={(on) => mute.mutate({ id: f.brand.id, on })} />
            <ConfirmButton size="sm" variant="ghost" onConfirm={() => unfollow.mutate(f.brand.id)} confirm={{ title: `Unfollow ${f.brand.companyName}?`, text: "You will stop getting alerts about their new campaigns.", confirmLabel: "Unfollow" }}>Unfollow</ConfirmButton>
          </div>
        ))}
      </div>
    </Modal>
  );
}

function SuggestionsRow() {
  const query = useApi<{ items: Suggestion[] }>("/following/suggestions", { limit: 12 });
  const follow = useAction((id: string) => api("/follow", { method: "POST", body: { brandId: id } }), { invalidate: ["/following"], success: "Following" });
  const items = query.data?.items ?? [];
  if (items.length === 0) return null;
  return (
    <section>
      <SectionTitle>Brands you may like</SectionTitle>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {items.map((s) => (
          <div key={s.brand.id} className="card flex w-40 shrink-0 flex-col items-center gap-2 p-3 text-center">
            <Link href={`/brands/${s.brand.handle}`} className="flex min-w-0 flex-col items-center gap-2">
              <Avatar name={s.brand.companyName} src={s.brand.logoUrl} size={48} />
              <span className="w-full truncate text-sm font-medium">{s.brand.companyName}</span>
              <span className="w-full truncate text-xs text-muted">{[...s.matchedNiches, ...s.matchedPlatforms].map(humanize).join(", ") || `@${s.brand.handle}`}</span>
            </Link>
            <Button size="sm" className="w-full" loading={follow.isPending && follow.variables === s.brand.id} onClick={() => follow.mutate(s.brand.id)}>Follow</Button>
          </div>
        ))}
      </div>
    </section>
  );
}

function Feed() {
  const [page, setPage] = useState(1);
  const query = useApi<Paged<Campaign>>("/following/feed", { page, limit: 10 }, { keep: true });
  return (
    <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="Your feed is ready when you are" text="Once you follow a brand, every new campaign they open shows up here first. Follow a few brands to get started." icon={<Heart className="size-5" />} />}>
      {(d) => (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {d.items.map((c) => <CampaignCard key={c.id} campaign={c} />)}
          </div>
          <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
        </div>
      )}
    </QueryState>
  );
}
