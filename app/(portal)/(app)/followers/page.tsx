"use client";

import Link from "next/link";
import { useState } from "react";
import { Search, Users } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { PlatformBadges } from "@/components/app/common";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { Avatar, Empty, Input, PageHeader, Pagination, QueryState } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { CreatorProfile, Paged } from "@/lib/types";

export default function FollowersPage() {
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
            <p className="mb-3 text-xs text-muted">{d.pagination.total} follower{d.pagination.total === 1 ? "" : "s"}</p>
            <div className="card divide-y divide-line overflow-hidden !p-0">
              {d.items.map((c) => (
                <Link key={c.id} href={`/creators/${c.handle}`} className="flex items-center gap-3 px-4 py-3 hover:bg-wash">
                  <Avatar name={c.displayName} src={c.avatarUrl} size={40} />
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{c.displayName}</p><p className="text-xs text-muted">@{c.handle} · followed {formatDate(c.followedAt)}</p></div>
                  <PlatformBadges platforms={c.platforms} />
                </Link>
              ))}
            </div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </RoleGate>
  );
}
