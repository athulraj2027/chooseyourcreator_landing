"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, Plus, Search, Share2 } from "lucide-react";
import { DataView, ViewBar, useViewMode, type Column } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { Avatar, Badge, Button, Card, ConfirmButton, Empty, Input, PageHeader, Pagination, QueryState, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { compact, formatDate, humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { startOAuth } from "@/lib/oauth";
import { useAction, useApi } from "@/lib/query";
import { ENABLED_PLATFORMS } from "@/lib/social";
import type { Platform, SocialAccount } from "@/lib/types";

const STATUSES = ["CONNECTED", "EXPIRED", "REVOKED", "UNVERIFIED"];
const SORTS = [
  { value: "platform", label: "Grouped by platform" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "followers_desc", label: "Most followers" },
  { value: "followers_asc", label: "Fewest followers" },
  { value: "engagement_desc", label: "Highest engagement" },
  { value: "name_asc", label: "Handle, A to Z" },
  { value: "last_synced_desc", label: "Recently synced" },
];
const PAGE_SIZE = 12;

type AccountsResponse = {
  accounts: SocialAccount[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

/** A small label above a number, used in the grid cards. */
function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

export default function SocialPage() {
  const { role, brand } = useAuth();
  const isBrand = role === "BRAND";
  // A brand sees the platforms it looks for creators on first.
  const connectable = [...ENABLED_PLATFORMS].sort((a, b) => Number(!!brand?.targetPlatforms.includes(b as Platform)) - Number(!!brand?.targetPlatforms.includes(a as Platform)));

  const { options } = useMeta();
  const [view, setView] = useViewMode("social", "grid");
  const [q, setQ] = useState("");
  const [platform, setPlatform] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("platform");
  const [page, setPage] = useState(1);
  const query = useApi<AccountsResponse>("/social/accounts", { q: q.trim(), platform, status, sort, page, limit: PAGE_SIZE }, { keep: true });

  const connect = useAction((platform: string) => startOAuth({ social: platform.toLowerCase() }));
  const opts = { invalidate: ["/social"] };
  const sync = useAction((id: string) => api(`/social/accounts/${id}/sync`, { method: "POST" }), { ...opts, success: "Stats refreshed" });
  const primary = useAction((id: string) => api(`/social/accounts/${id}/primary`, { method: "PATCH" }), { ...opts, success: "Primary account updated" });
  const remove = useAction((id: string) => api(`/social/accounts/${id}`, { method: "DELETE" }), { ...opts, success: "Disconnected" });

  const activeFilters = (platform ? 1 : 0) + (status ? 1 : 0) + (sort !== "platform" ? 1 : 0);
  const resetFilters = () => {
    setPlatform("");
    setStatus("");
    setSort("platform");
    setPage(1);
  };
  const filtersOn = activeFilters > 0 || q.trim() !== "";

  const actionsFor = (a: SocialAccount) => (
    <div className="flex flex-wrap gap-2">
      {a.status !== "CONNECTED" && (
        <Button className="min-h-10" loading={connect.isPending && connect.variables === a.platform} onClick={() => connect.mutate(a.platform)}>Reconnect</Button>
      )}
      <Button className="min-h-10" variant="ghost" loading={sync.isPending && sync.variables === a.id} onClick={() => sync.mutate(a.id)}>Refresh</Button>
      {!a.isPrimary && (
        <Button className="min-h-10" variant="ghost" loading={primary.isPending && primary.variables === a.id} onClick={() => primary.mutate(a.id)}>Make primary</Button>
      )}
      <ConfirmButton
        className="min-h-10"
        variant="subtle"
        loading={remove.isPending && remove.variables === a.id}
        onConfirm={() => remove.mutate(a.id)}
        confirm={{
          title: "Disconnect this account?",
          text: a.isPrimary
            ? `This is your primary ${humanize(a.platform)} account. We stop tracking its stats, and you will have no primary ${humanize(a.platform)} account until you choose another one.`
            : "We stop tracking this account's stats. You can connect it again later.",
          confirmLabel: "Disconnect",
          tone: "danger",
        }}
      >
        Disconnect
      </ConfirmButton>
    </div>
  );

  const profileLink = (a: SocialAccount) =>
    a.profileUrl ? (
      <a href={a.profileUrl} target="_blank" rel="noreferrer" aria-label={`Open @${a.handle} on ${humanize(a.platform)}`} className="grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-wash hover:text-ink">
        <ExternalLink className="size-4" />
      </a>
    ) : null;

  const columns: Column<SocialAccount>[] = [
    {
      key: "account",
      header: "Account",
      className: "min-w-64",
      cell: (a) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={a.displayName ?? a.handle} src={a.avatarUrl} size={36} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">@{a.handle}</p>
            {a.displayName && <p className="truncate text-xs text-muted">{a.displayName}</p>}
          </div>
        </div>
      ),
    },
    { key: "platform", header: "Platform", cell: (a) => <span className="whitespace-nowrap text-sm font-medium">{humanize(a.platform)}</span> },
    {
      key: "status",
      header: "Status",
      cell: (a) => (
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge status={a.status} />
          {a.isPrimary && <Badge tone="blue">Primary</Badge>}
        </div>
      ),
    },
    { key: "followers", header: "Followers", align: "right", cell: (a) => <span className="text-sm tabular-nums">{compact(a.followersCount)}</span> },
    { key: "engagement", header: "Engagement", align: "right", cell: (a) => <span className="text-sm tabular-nums">{a.engagementRate != null ? `${a.engagementRate}%` : "n/a"}</span> },
    { key: "synced", header: "Last synced", cell: (a) => <span className="whitespace-nowrap text-xs text-muted">{formatDate(a.lastSyncedAt)}</span> },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "min-w-72",
      cell: (a) => (
        <div className="flex items-center justify-end gap-2">
          {profileLink(a)}
          {actionsFor(a)}
        </div>
      ),
    },
  ];

  const platformOptions = options("platforms").map((p) => ({ value: p.value, label: p.label }));

  return (
    <>
      <PageHeader
        title="Social accounts"
        subtitle={
          isBrand
            ? "Optional. If your brand has a channel or page, connect it so creators can see it on your profile. We only read public stats and never post for you."
            : "Optional, but brands check your reach before approving you. You can connect several accounts per platform and choose which is primary. We only read public stats and never post for you."
        }
        actions={
          <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:justify-end">
            {connectable.map((p) => (
              <Button
                key={p}
                className="min-h-11 flex-1 sm:flex-none"
                variant="primary"
                loading={connect.isPending && connect.variables === p}
                disabled={connect.isPending}
                onClick={() => connect.mutate(p)}
              >
                <Plus className="size-4" /> Connect {humanize(p)}
              </Button>
            ))}
          </div>
        }
      />

      <FilterPanel
        active={activeFilters}
        onClear={resetFilters}
        summary={sort !== "platform" ? SORTS.find((s) => s.value === sort)?.label : undefined}
        lead={
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              className="!min-h-11 !pl-9 !text-base sm:!text-sm"
              placeholder="Search handle or name"
              aria-label="Search social accounts"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <FilterSelect label="Platform" value={platform} allLabel="All platforms" options={platformOptions} onChange={(v) => { setPlatform(v); setPage(1); }} />
          <FilterSelect label="Status" value={status} allLabel="All statuses" options={STATUSES.map((s) => ({ value: s, label: humanize(s) }))} onChange={(v) => { setStatus(v); setPage(1); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "platform"} options={SORTS} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>

      <QueryState
        query={query}
        isEmpty={(d) => d.accounts.length === 0}
        empty={
          filtersOn ? (
            <Empty
              title="No accounts match"
              text="Try another search or clear the filters."
              action={<Button variant="ghost" onClick={() => { setQ(""); resetFilters(); }}>Clear search and filters</Button>}
              icon={<Search className="size-5" />}
            />
          ) : (
            <Empty
              title="No accounts connected"
              text={
                isBrand
                  ? `If your brand is on ${connectable.map(humanize).join(" or ")}, connect it to show creators your channel. You can skip this.`
                  : `Connect ${connectable.map(humanize).join(" or ")} to show brands your real follower and engagement numbers.`
              }
              icon={<Share2 className="size-5" />}
            />
          )
        }
      >
        {(d) => (
          <>
            <ViewBar mode={view} onMode={setView}>
              {d.pagination.total} account{d.pagination.total === 1 ? "" : "s"}
            </ViewBar>
            <DataView
              items={d.accounts}
              mode={view}
              getKey={(a) => a.id}
              columns={columns}
              renderCard={(a) => (
                <Card className="flex h-full flex-col gap-4 !p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={a.displayName ?? a.handle} src={a.avatarUrl} size={44} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold">@{a.handle}</p>
                      <p className="truncate text-sm text-muted">
                        {humanize(a.platform)}
                        {a.displayName ? ` · ${a.displayName}` : ""}
                      </p>
                    </div>
                    {profileLink(a)}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={a.status} />
                    {a.isPrimary && <Badge tone="blue">Primary</Badge>}
                  </div>
                  <dl className="grid grid-cols-3 gap-3 border-y border-line py-3">
                    <Metric label="Followers">{compact(a.followersCount)}</Metric>
                    <Metric label="Engagement">{a.engagementRate != null ? `${a.engagementRate}%` : "n/a"}</Metric>
                    <Metric label="Synced">{formatDate(a.lastSyncedAt)}</Metric>
                  </dl>
                  {a.status !== "CONNECTED" && (
                    <p className="text-xs text-amber-700 dark:text-amber-400">This connection stopped working. Reconnect to keep your stats up to date.</p>
                  )}
                  <div className="mt-auto">{actionsFor(a)}</div>
                </Card>
              )}
            />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
