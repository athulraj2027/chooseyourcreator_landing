"use client";

import { useState } from "react";
import { Megaphone, Search } from "lucide-react";
import { CampaignCard } from "@/components/app/common";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { ChipSelect, Empty, Input, LinkButton, Pagination, PageHeader, QueryState, Tabs } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useMeta } from "@/lib/meta";
import { useApi } from "@/lib/query";
import type { Campaign, Paged } from "@/lib/types";

export default function CampaignsPage() {
  const { role } = useAuth();
  return role === "BRAND" ? <BrandCampaigns /> : <Discover />;
}

function Discover() {
  const { options } = useMeta();
  const [q, setQ] = useState("");
  const [platform, setPlatform] = useState<string[]>([]);
  const [niche, setNiche] = useState("");
  const [comp, setComp] = useState("");
  const [minBudget, setMinBudget] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const reset = () => setPage(1);
  const active = [platform.length > 0, niche, comp, minBudget, sort !== "newest"].filter(Boolean).length;
  const clear = () => { setPlatform([]); setNiche(""); setComp(""); setMinBudget(""); setSort("newest"); reset(); };

  const query = useApi<Paged<Campaign>>(
    "/campaigns",
    { q: q.trim(), platform, niche, compensationType: comp, minBudget, sort, page, limit: 12 },
    { keep: true },
  );

  return (
    <>
      <PageHeader title="Find campaigns" subtitle="Open campaigns from brands, matched to what you create." />
      <FilterPanel
        active={active}
        onClear={clear}
        lead={
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input className="!min-h-11 !pl-9 !text-base sm:!text-sm" placeholder="Search campaigns" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} />
          </div>
        }
      >
        <ChipSelect label="Platform" options={options("platforms")} value={platform} onChange={(v) => { setPlatform(v); reset(); }} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FilterSelect label="Niche" value={niche} allLabel="Any" options={options("niches")} onChange={(v) => { setNiche(v); reset(); }} />
          <FilterSelect label="Compensation" value={comp} allLabel="Any" options={options("campaignCompensationTypes")} onChange={(v) => { setComp(v); reset(); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={[{ value: "newest", label: "Newest" }, { value: "budget_desc", label: "Highest budget" }, { value: "deadline_asc", label: "Closing soon" }]} onChange={(v) => { setSort(v); reset(); }} />
          <div className="space-y-1">
            <label className="block text-[11px] font-medium uppercase tracking-wide text-muted">Min budget</label>
            <Input className="!min-h-12 !rounded-xl !text-base sm:!text-sm" type="number" min={0} placeholder="₹" value={minBudget} onChange={(e) => { setMinBudget(e.target.value); reset(); }} />
          </div>
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No campaigns match" text="Try removing a filter." icon={<Megaphone className="size-5" />} />}>
        {(d) => (
          <>
            <p className="mb-3 text-xs text-muted">{d.pagination.total} campaigns</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{d.items.map((c) => <CampaignCard key={c.id} campaign={c} />)}</div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}

const STATUSES = ["", "OPEN", "DRAFT", "PAUSED", "FULL", "COMPLETED", "CANCELLED"] as const;

function BrandCampaigns() {
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("");
  const [page, setPage] = useState(1);
  const query = useApi<Paged<Campaign>>("/campaigns/mine", { status, page, limit: 12 }, { keep: true });

  return (
    <>
      <PageHeader title="Campaigns" subtitle="Everything you've posted." actions={<LinkButton href="/campaigns/new" variant="primary">New campaign</LinkButton>} />
      <Tabs
        tabs={STATUSES.map((s) => ({ id: s, label: s === "" ? "All" : s.charAt(0) + s.slice(1).toLowerCase() }))}
        value={status}
        onChange={(s) => { setStatus(s); setPage(1); }}
      />
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No campaigns here" icon={<Megaphone className="size-5" />} action={<LinkButton href="/campaigns/new" variant="primary">New campaign</LinkButton>} />}>
        {(d) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{d.items.map((c) => <CampaignCard key={c.id} campaign={c} />)}</div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
