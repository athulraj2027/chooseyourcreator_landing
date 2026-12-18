"use client";

import { NewCampaignButton } from "@/components/app/NewCampaignButton";
import { useState } from "react";
import { Megaphone, Search } from "lucide-react";
import { CampaignCard } from "@/components/app/common";
import { campaignColumns } from "@/components/app/columns";
import { DataView, ViewBar, useViewMode } from "@/components/app/dataview";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { ChipSelect, Empty, Input, LinkButton, Pagination, PageHeader, QueryState } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { useApi } from "@/lib/query";
import type { Campaign, Paged } from "@/lib/types";

export default function CampaignsPage() {
  const { role } = useAuth();
  return role === "BRAND" ? <BrandCampaigns /> : <Discover />;
}

function Discover() {
  const { options } = useMeta();
  const [view, setView] = useViewMode("campaigns-discover");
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
            <ViewBar mode={view} onMode={setView}>{d.pagination.total} campaigns</ViewBar>
            <DataView items={d.items} mode={view} getKey={(c) => c.id} renderCard={(c) => <CampaignCard campaign={c} />} columns={campaignColumns()} rowHref={(c) => `/campaigns/${c.id}`} />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}

const CAMPAIGN_STATUSES = ["OPEN", "DRAFT", "PAUSED", "FULL", "COMPLETED", "CANCELLED"];
const BRAND_SORTS = [{ value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }, { value: "budget_desc", label: "Highest budget" }, { value: "deadline_asc", label: "Ending soonest" }];

function BrandCampaigns() {
  const [view, setView] = useViewMode("campaigns-mine");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [visibility, setVisibility] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const reset = () => setPage(1);
  const active = [status, visibility, sort !== "newest"].filter(Boolean).length;
  const query = useApi<Paged<Campaign>>("/campaigns/mine", { status, visibility, q: q.trim(), sort, page, limit: 12 }, { keep: true });

  return (
    <>
      <PageHeader title="Campaigns" subtitle="Everything you've posted." actions={<NewCampaignButton />} />
      <FilterPanel
        active={active}
        onClear={() => { setStatus(""); setVisibility(""); setSort("newest"); reset(); }}
        lead={
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input className="!min-h-11 !pl-9 !text-base sm:!text-sm" placeholder="Search your campaigns" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} />
          </div>
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <FilterSelect label="Status" value={status} allLabel="All statuses" options={CAMPAIGN_STATUSES.map((s) => ({ value: s, label: humanize(s) }))} onChange={(v) => { setStatus(v); reset(); }} />
          <FilterSelect label="Visibility" value={visibility} allLabel="Public and private" options={[{ value: "PUBLIC", label: "Public" }, { value: "PRIVATE", label: "Private" }]} onChange={(v) => { setVisibility(v); reset(); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={BRAND_SORTS} onChange={(v) => { setSort(v); reset(); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title={active || q ? "No campaigns match" : "No campaigns here"} text={active || q ? "Try removing a filter." : undefined} icon={<Megaphone className="size-5" />} action={<LinkButton href="/campaigns/new" variant="primary">New campaign</LinkButton>} />}>
        {(d) => (
          <>
            <ViewBar mode={view} onMode={setView}>{d.pagination.total} campaign{d.pagination.total === 1 ? "" : "s"}</ViewBar>
            <DataView items={d.items} mode={view} getKey={(c) => c.id} renderCard={(c) => <CampaignCard campaign={c} />} columns={campaignColumns()} rowHref={(c) => `/campaigns/${c.id}`} />
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
