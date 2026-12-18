"use client";

import { useState } from "react";
import { Search, Users } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { creatorColumns } from "@/components/app/columns";
import { CreatorCard } from "@/components/app/common";
import { DataView, ViewBar, useViewMode } from "@/components/app/dataview";
import { InviteModal } from "@/components/app/InviteModal";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { Button, ChipSelect, Empty, Input, PageHeader, Pagination, QueryState, TextField } from "@/components/ui";
import { useMeta } from "@/lib/meta";
import { useApi } from "@/lib/query";
import type { CreatorProfile, Paged } from "@/lib/types";

export default function CreatorsPage() {
  const { options } = useMeta();
  const [view, setView] = useViewMode("creators");
  const [q, setQ] = useState("");
  const [niche, setNiche] = useState<string[]>([]);
  const [platform, setPlatform] = useState<string[]>([]);
  const [country, setCountry] = useState("");
  const [maxRate, setMaxRate] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [invite, setInvite] = useState<CreatorProfile | null>(null);
  const r = () => setPage(1);
  const active = [niche.length > 0, platform.length > 0, country, maxRate, sort !== "newest"].filter(Boolean).length;
  const clear = () => { setNiche([]); setPlatform([]); setCountry(""); setMaxRate(""); setSort("newest"); r(); };

  const query = useApi<Paged<CreatorProfile>>("/creators", { q: q.trim(), niche, platform, country: country.trim(), maxRate, sort, page, limit: 12 }, { keep: true });

  return (
    <RoleGate role="BRAND">
      <PageHeader title="Find creators" subtitle="Browse creators and invite them to a campaign." />
      <FilterPanel
        active={active}
        onClear={clear}
        lead={
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input className="!min-h-11 !pl-9 !text-base sm:!text-sm" placeholder="Search by name or handle" value={q} onChange={(e) => { setQ(e.target.value); r(); }} />
          </div>
        }
      >
        <ChipSelect label="Platform" options={options("platforms")} value={platform} onChange={(v) => { setPlatform(v); r(); }} />
        <ChipSelect label="Niche" options={options("niches")} value={niche} onChange={(v) => { setNiche(v); r(); }} />
        <div className="grid gap-3 sm:grid-cols-3">
          <TextField label="Country" value={country} onChange={(e) => { setCountry(e.target.value); r(); }} />
          <TextField label="Max starting rate" type="number" min={0} value={maxRate} onChange={(e) => { setMaxRate(e.target.value); r(); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} onChange={(v) => { setSort(v); r(); }} options={[{ value: "newest", label: "Newest" }, { value: "top_rated", label: "Top rated" }, { value: "rate_asc", label: "Rate: low to high" }, { value: "rate_desc", label: "Rate: high to low" }]} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No creators match" icon={<Users className="size-5" />} />}>
        {(d) => (
          <>
            <ViewBar mode={view} onMode={setView}>{d.pagination.total} creator{d.pagination.total === 1 ? "" : "s"}</ViewBar>
            <DataView
              items={d.items}
              mode={view}
              getKey={(c) => c.id}
              renderCard={(c) => <CreatorCard creator={c} action={<Button size="sm" onClick={() => setInvite(c)}>Invite</Button>} />}
              columns={creatorColumns({ header: "", cell: (c) => <Button size="sm" onClick={() => setInvite(c)}>Invite</Button> })}
              rowHref={(c) => `/creators/${c.handle}`}
            />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      {invite && <InviteModal creator={invite} onClose={() => setInvite(null)} />}
    </RoleGate>
  );
}
