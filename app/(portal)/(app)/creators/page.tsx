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

/** Audience-size tiers; picking one fills the followers range below it. */
const TIERS = [
  { value: "", label: "Any size", min: "", max: "" },
  { value: "nano", label: "Nano · under 10K", min: "", max: "9999" },
  { value: "micro", label: "Micro · 10K–100K", min: "10000", max: "100000" },
  { value: "macro", label: "Macro · 100K–1M", min: "100000", max: "1000000" },
  { value: "mega", label: "Mega · 1M+", min: "1000000", max: "" },
];

export default function CreatorsPage() {
  const { options } = useMeta();
  const [view, setView] = useViewMode("creators");
  const [q, setQ] = useState("");
  const [niche, setNiche] = useState<string[]>([]);
  const [platform, setPlatform] = useState<string[]>([]);
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [language, setLanguage] = useState("");
  const [minFollowers, setMinFollowers] = useState("");
  const [maxFollowers, setMaxFollowers] = useState("");
  const [minEngagement, setMinEngagement] = useState("");
  const [minRating, setMinRating] = useState("");
  const [openToOffers, setOpenToOffers] = useState("");
  const [minRate, setMinRate] = useState("");
  const [maxRate, setMaxRate] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [invite, setInvite] = useState<CreatorProfile | null>(null);
  const r = () => setPage(1);
  const tier = TIERS.find((t) => t.min === minFollowers && t.max === maxFollowers)?.value ?? "custom";
  const active = [niche.length > 0, platform.length > 0, country, city, language, minFollowers, maxFollowers, minEngagement, minRating, openToOffers, minRate, maxRate, sort !== "newest"].filter(Boolean).length;
  const clear = () => { setNiche([]); setPlatform([]); setCountry(""); setCity(""); setLanguage(""); setMinFollowers(""); setMaxFollowers(""); setMinEngagement(""); setMinRating(""); setOpenToOffers(""); setMinRate(""); setMaxRate(""); setSort("newest"); r(); };
  // A minimum can never end up above its maximum: whichever box was changed last wins and the other follows.
  const fixFollowers = (changed: "min" | "max") => {
    if (minFollowers.trim() && maxFollowers.trim() && Number(minFollowers) > Number(maxFollowers)) (changed === "min" ? setMaxFollowers(minFollowers) : setMinFollowers(maxFollowers));
  };
  const fixRate = (changed: "min" | "max") => {
    if (minRate.trim() && maxRate.trim() && Number(minRate) > Number(maxRate)) (changed === "min" ? setMaxRate(minRate) : setMinRate(maxRate));
  };

  const query = useApi<Paged<CreatorProfile>>("/creators", { q: q.trim(), niche, platform, country: country.trim(), city: city.trim(), language: language.trim(), minFollowers, maxFollowers, minEngagement, minRating, openToOffers, minRate, maxRate, sort, page, limit: 12 }, { keep: true });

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
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <TextField label="Country" value={country} onChange={(e) => { setCountry(e.target.value); r(); }} />
          <TextField label="City" value={city} onChange={(e) => { setCity(e.target.value); r(); }} />
          <TextField label="Language" value={language} onChange={(e) => { setLanguage(e.target.value); r(); }} />
          <FilterSelect label="Availability" value={openToOffers} highlight={!!openToOffers} onChange={(v) => { setOpenToOffers(v); r(); }} options={[{ value: "", label: "Any" }, { value: "true", label: "Open to offers" }]} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FilterSelect label="Audience size" value={tier} highlight={tier !== ""} onChange={(v) => { const t = TIERS.find((x) => x.value === v); if (t) { setMinFollowers(t.min); setMaxFollowers(t.max); r(); } }} options={[...TIERS.map(({ value, label }) => ({ value, label })), ...(tier === "custom" ? [{ value: "custom", label: "Custom range" }] : [])]} />
          <TextField label="Min followers" type="number" inputMode="numeric" min={0} value={minFollowers} onChange={(e) => { setMinFollowers(e.target.value); r(); }} onBlur={() => fixFollowers("min")} />
          <TextField label="Max followers" type="number" inputMode="numeric" min={0} value={maxFollowers} onChange={(e) => { setMaxFollowers(e.target.value); r(); }} onBlur={() => fixFollowers("max")} />
          <FilterSelect label="Engagement" value={minEngagement} highlight={!!minEngagement} onChange={(v) => { setMinEngagement(v); r(); }} options={[{ value: "", label: "Any" }, { value: "2", label: "2% or more" }, { value: "4", label: "4% or more" }, { value: "6", label: "6% or more" }]} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FilterSelect label="Rating" value={minRating} highlight={!!minRating} onChange={(v) => { setMinRating(v); r(); }} options={[{ value: "", label: "Any" }, { value: "3", label: "3 stars and up" }, { value: "4", label: "4 stars and up" }, { value: "4.5", label: "4.5 stars and up" }]} />
          <TextField label="Min starting rate" type="number" inputMode="numeric" min={0} value={minRate} onChange={(e) => { setMinRate(e.target.value); r(); }} onBlur={() => fixRate("min")} />
          <TextField label="Max starting rate" type="number" inputMode="numeric" min={0} value={maxRate} onChange={(e) => { setMaxRate(e.target.value); r(); }} onBlur={() => fixRate("max")} />
          <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} onChange={(v) => { setSort(v); r(); }} options={[{ value: "newest", label: "Newest" }, { value: "followers_desc", label: "Most followers" }, { value: "followers_asc", label: "Fewest followers" }, { value: "engagement_desc", label: "Highest engagement" }, { value: "top_rated", label: "Top rated" }, { value: "rate_asc", label: "Rate: low to high" }, { value: "rate_desc", label: "Rate: high to low" }]} />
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
