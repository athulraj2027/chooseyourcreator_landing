"use client";

import { useState } from "react";
import { Search, Users } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { CreatorCard } from "@/components/app/common";
import { InviteModal } from "@/components/app/InviteModal";
import { Button, ChipSelect, Empty, Input, PageHeader, Pagination, QueryState, SelectField, TextField } from "@/components/ui";
import { useMeta } from "@/lib/meta";
import { useApi } from "@/lib/query";
import type { CreatorProfile, Paged } from "@/lib/types";

export default function CreatorsPage() {
  const { options } = useMeta();
  const [q, setQ] = useState("");
  const [niche, setNiche] = useState<string[]>([]);
  const [platform, setPlatform] = useState<string[]>([]);
  const [country, setCountry] = useState("");
  const [maxRate, setMaxRate] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [invite, setInvite] = useState<CreatorProfile | null>(null);
  const r = () => setPage(1);

  const query = useApi<Paged<CreatorProfile>>("/creators", { q: q.trim(), niche, platform, country: country.trim(), maxRate, sort, page, limit: 12 }, { keep: true });

  return (
    <RoleGate role="BRAND">
      <PageHeader title="Find creators" subtitle="Browse creators and invite them to a campaign." />
      <div className="card mb-6 space-y-4 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input className="!pl-9" placeholder="Search by name or handle" value={q} onChange={(e) => { setQ(e.target.value); r(); }} />
        </div>
        <ChipSelect label="Platform" options={options("platforms")} value={platform} onChange={(v) => { setPlatform(v); r(); }} />
        <ChipSelect label="Niche" options={options("niches")} value={niche} onChange={(v) => { setNiche(v); r(); }} />
        <div className="grid gap-3 sm:grid-cols-3">
          <TextField label="Country" value={country} onChange={(e) => { setCountry(e.target.value); r(); }} />
          <TextField label="Max starting rate" type="number" min={0} value={maxRate} onChange={(e) => { setMaxRate(e.target.value); r(); }} />
          <SelectField label="Sort" value={sort} onChange={(e) => { setSort(e.target.value); r(); }} options={[{ value: "newest", label: "Newest" }, { value: "top_rated", label: "Top rated" }, { value: "rate_asc", label: "Rate: low to high" }, { value: "rate_desc", label: "Rate: high to low" }]} />
        </div>
      </div>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No creators match" icon={<Users className="size-5" />} />}>
        {(d) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {d.items.map((c) => <CreatorCard key={c.id} creator={c} action={<Button size="sm" onClick={() => setInvite(c)}>Invite</Button>} />)}
            </div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      {invite && <InviteModal creator={invite} onClose={() => setInvite(null)} />}
    </RoleGate>
  );
}
