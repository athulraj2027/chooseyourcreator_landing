"use client";

import Link from "next/link";
import { useState } from "react";
import { Search, Users } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { creatorColumns } from "@/components/app/columns";
import { PlatformBadges } from "@/components/app/common";
import { DataView, ViewBar, useViewMode } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { Avatar, Empty, Input, PageHeader, Pagination, QueryState } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { CreatorProfile, Paged } from "@/lib/types";

export default function FollowersPage() {
  const [view, setView] = useViewMode("followers");
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");
  const query = useApi<Paged<CreatorProfile & { followedAt: string }>>("/followers/mine", { q: q.trim(), sort, page, limit: 20 }, { keep: true });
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
                <Link href={`/creators/${c.handle}`} className="card lift flex flex-col gap-3 p-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={c.displayName} src={c.avatarUrl} size={44} />
                    <div className="min-w-0"><p className="truncate font-medium">{c.displayName}</p><p className="truncate text-xs text-muted">@{c.handle}</p></div>
                  </div>
                  <PlatformBadges platforms={c.platforms} />
                  <p className="mt-auto text-xs text-muted">Followed {formatDate(c.followedAt)}</p>
                </Link>
              )}
              columns={creatorColumns({ header: "Followed", cell: (c) => <span className="whitespace-nowrap text-muted">{formatDate((c as CreatorProfile & { followedAt: string }).followedAt)}</span> })}
              rowHref={(c) => `/creators/${c.handle}`}
            />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </RoleGate>
  );
}
