"use client";

import Link from "next/link";
import { useState } from "react";
import { Users } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { PlatformBadges } from "@/components/app/common";
import { Avatar, Empty, PageHeader, Pagination, QueryState } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { CreatorProfile, Paged } from "@/lib/types";

export default function FollowersPage() {
  const [page, setPage] = useState(1);
  const query = useApi<Paged<CreatorProfile & { followedAt: string }>>("/followers/mine", { page, limit: 20 });
  return (
    <RoleGate role="BRAND">
      <PageHeader title="Followers" subtitle="Creators who follow your brand get alerts when you post a campaign." />
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No followers yet" text="Publish public campaigns and keep your profile complete." icon={<Users className="size-5" />} />}>
        {(d) => (
          <>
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
