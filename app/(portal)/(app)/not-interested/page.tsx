"use client";

import Link from "next/link";
import { useState } from "react";
import { Search, Undo2, UserX } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { creatorColumns } from "@/components/app/columns";
import { PlatformBadges } from "@/components/app/common";
import { DataView, ViewBar, useViewMode } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { Avatar, Button, ConfirmModal, Empty, Input, PageHeader, Pagination, QueryState } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { CreatorProfile, Paged } from "@/lib/types";

type Marked = CreatorProfile & { reason: string; markedAt: string };

const SORTS = [{ value: "newest", label: "Recently added" }, { value: "oldest", label: "Oldest first" }, { value: "name", label: "Name A to Z" }];

export default function NotInterestedPage() {
  const [view, setView] = useViewMode("not-interested");
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");
  const [undoing, setUndoing] = useState<Marked | null>(null);
  const query = useApi<Paged<Marked>>("/followers/not-interested", { q: q.trim(), sort, page, limit: 20 }, { keep: true });
  const undo = useAction((c: Marked) => api(`/followers/not-interested/${c.id}`, { method: "DELETE" }), {
    invalidate: ["/followers", "/creators", "/campaigns"],
    success: "Removed from Not interested",
    onSuccess: () => {
      setUndoing(null);
      setPage(1);
    },
  });
  const undoButton = (c: Marked) => (
    <Button variant="ghost" size="sm" className="min-h-10 w-full whitespace-nowrap" onClick={() => setUndoing(c)}><Undo2 className="size-4" />Undo</Button>
  );
  return (
    <RoleGate role="BRAND">
      <PageHeader title="Not interested" subtitle="These creators are not suggested to you and cannot see your campaigns." />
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
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={SORTS} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title={q ? "No creators match" : "Nobody here"} text={q ? "Try another name." : "Creators you mark as not interested on the Followers page appear here."} icon={<UserX className="size-5" />} />}>
        {(d) => (
          <>
            <ViewBar mode={view} onMode={setView}>{d.pagination.total} creator{d.pagination.total === 1 ? "" : "s"}</ViewBar>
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
                  <p className="whitespace-pre-wrap break-words rounded-lg bg-wash p-3 text-sm">{c.reason}</p>
                  <p className="mt-auto text-xs text-muted">Added {formatDate(c.markedAt)}</p>
                  {undoButton(c)}
                </div>
              )}
              columns={[
                // Who, why, when and the way back: the rest of the creator's numbers do not matter here.
                ...creatorColumns().filter((col) => col.key === "creator"),
                { key: "reason", header: "Reason", cell: (c) => <span className="block w-64 whitespace-pre-wrap break-words">{(c as Marked).reason}</span> },
                { key: "added", header: "Added", cell: (c) => <span className="whitespace-nowrap text-muted">{formatDate((c as Marked).markedAt)}</span> },
                { key: "actions", header: "", align: "right", cell: (c) => undoButton(c as Marked) },
              ]}
              rowHref={(c) => `/creators/${c.handle}`}
            />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      <ConfirmModal
        open={undoing !== null}
        onClose={() => setUndoing(null)}
        onConfirm={() => undoing && undo.mutate(undoing)}
        loading={undo.isPending}
        title={`Undo for ${undoing?.displayName ?? "this creator"}?`}
        text="They can see your campaigns again and may be suggested to you. Their follow, applications and invitations are not restored, and your note is deleted."
        confirmLabel="Undo"
      />
    </RoleGate>
  );
}
