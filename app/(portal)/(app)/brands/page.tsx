"use client";

import { useState } from "react";
import { Building2, Search } from "lucide-react";
import { BrandCard } from "@/components/app/common";
import { FollowButton } from "@/components/app/FollowButton";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { Empty, Input, PageHeader, Pagination, QueryState } from "@/components/ui";
import { useMeta } from "@/lib/meta";
import { useApi } from "@/lib/query";
import type { BrandProfile, Paged } from "@/lib/types";

export default function BrandsPage() {
  const { options } = useMeta();
  const [q, setQ] = useState("");
  const [industry, setIndustry] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const active = [industry, sort !== "newest"].filter(Boolean).length;
  const query = useApi<Paged<BrandProfile>>("/brands", { q: q.trim(), industry, sort, page, limit: 12 }, { keep: true });

  return (
    <>
      <PageHeader title="Brands" subtitle="Follow brands to hear when they post new campaigns." />
      <FilterPanel
        active={active}
        onClear={() => { setIndustry(""); setSort("newest"); setPage(1); }}
        lead={
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input className="!min-h-11 !pl-9 !text-base sm:!text-sm" placeholder="Search brands" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <FilterSelect label="Industry" value={industry} allLabel="Any industry" options={options("niches")} onChange={(v) => { setIndustry(v); setPage(1); }} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={[{ value: "newest", label: "Newest" }, { value: "name_asc", label: "Name A–Z" }, { value: "top_rated", label: "Top rated" }]} onChange={(v) => { setSort(v); setPage(1); }} />
        </div>
      </FilterPanel>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No brands found" icon={<Building2 className="size-5" />} />}>
        {(d) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{d.items.map((b) => <BrandCard key={b.id} brand={b} action={<FollowButton brandId={b.id} />} />)}</div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
