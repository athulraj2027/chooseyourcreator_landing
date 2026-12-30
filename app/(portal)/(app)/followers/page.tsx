"use client";

import Link from "next/link";
import { useState } from "react";
import { Search, UserMinus, UserX, Users } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { creatorColumns } from "@/components/app/columns";
import { PlatformBadges } from "@/components/app/common";
import { DataView, ViewBar, useViewMode } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { NotInterestedModal } from "@/components/app/NotInterestedModal";
import { Avatar, Button, ConfirmModal, Empty, Input, PageHeader, Pagination, QueryState } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { CreatorProfile, Paged } from "@/lib/types";

type Follower = CreatorProfile & { followedAt: string };

export default function FollowersPage() {
  const [view, setView] = useViewMode("followers");
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");
  const query = useApi<Paged<Follower>>("/followers/mine", { q: q.trim(), sort, page, limit: 20 }, { keep: true });
  const [removing, setRemoving] = useState<CreatorProfile | null>(null);
  const [marking, setMarking] = useState<CreatorProfile | null>(null);
  const remove = useAction((c: CreatorProfile) => api(`/followers/mine/${c.id}`, { method: "DELETE" }), {
    invalidate: ["/followers"],
    success: "Follower removed",
    onSuccess: () => {
      setRemoving(null);
      setPage(1);
    },
  });
  const actions = (c: CreatorProfile) => (
    <div className="flex gap-2">
      <Button variant="ghost" size="sm" className="min-h-10 flex-1 whitespace-nowrap" onClick={() => setRemoving(c)}><UserMinus className="size-4" />Remove</Button>
      <Button variant="ghost" size="sm" className="min-h-10 flex-1 whitespace-nowrap" onClick={() => setMarking(c)}><UserX className="size-4" />Not interested</Button>
    </div>
  );
  return (
    <RoleGate role="BRAND">
      <PageHeader title="Followers" subtitle="Creators who follow your brand get alerts when you post a campaign." />
      <FilterPanel
        active={sort !== "newest" ? 1 : 0}
        onClear={() => { setSort("newest"); setPage(1); }}
        lead={
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input className="!min-h-11 !pl-9 !text-base sm:!text-sm" placeholder="Search by name or handle" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
        }
      >
        <div className="grid gap-3 sm:max-w-xs">
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={[{ value: "newest", label: "Newest follower" }, { value: "oldest", label: "Oldest follower" }, { value: "name", label: "Name A to Z" }]} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title={q ? "No followers match" : "No followers yet"} text={q ? "Try another name." : "Publish public campaigns and keep your profile complete."} icon={<Users className="size-5" />} />}>
        {(d) => (
          <>
            <ViewBar mode={view} onMode={setView}>{d.pagination.total} follower{d.pagination.total === 1 ? "" : "s"}</ViewBar>
            <DataView
              items={d.items}
              mode={view}
              getKey={(c) => c.id}
              renderCard={(c) => (
                <div className="card flex flex-col gap-3 p-5">
                  <Link href={`/creators/${c.handle}`} className="flex items-center gap-3">
                    <Avatar name={c.displayName} src={c.avatarUrl} size={44} />
                    <div className="min-w-0"><p className="truncate font-medium">{c.displayName}</p><p className="truncate text-xs text-muted">@{c.handle}</p></div>
                  </Link>
                  <PlatformBadges platforms={c.platforms} />
                  <p className="mt-auto text-xs text-muted">Followed {formatDate(c.followedAt)}</p>
                  {actions(c)}
                </div>
              )}
              columns={[
                ...creatorColumns({ header: "Followed", cell: (c) => <span className="whitespace-nowrap text-muted">{formatDate((c as Follower).followedAt)}</span> }),
                { key: "actions", header: "", align: "right", cell: actions },
              ]}
              rowHref={(c) => `/creators/${c.handle}`}
            />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      <ConfirmModal
        open={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing)}
        loading={remove.isPending}
        danger
        title={`Remove ${removing?.displayName ?? "follower"}?`}
        text="They stop following you and no longer get alerts for your new campaigns. They can follow you again."
        confirmLabel="Remove"
      />
      {marking && <NotInterestedModal creator={marking} onClose={() => { setMarking(null); setPage(1); }} />}
    </RoleGate>
  );
}
