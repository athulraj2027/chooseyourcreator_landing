"use client";

import { useParams } from "next/navigation";
import { Globe } from "lucide-react";
import { BrandSocial } from "@/components/app/BrandSocial";
import { PlatformBadges } from "@/components/app/common";
import { FollowButton } from "@/components/app/FollowButton";
import { PublicReviews } from "@/components/app/reviews";
import { Avatar, Badge, Card, DefinitionList, QueryState, Tags } from "@/components/ui";
import { compact, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { BrandProfile } from "@/lib/types";

export default function BrandProfilePage() {
  const { handle } = useParams<{ handle: string }>();
  const query = useApi<{ profile: BrandProfile }>(`/brands/${handle}`);
  return (
    <QueryState query={query}>
      {({ profile: p }) => (
        <div className="space-y-6">
          <Card className="flex flex-wrap items-start gap-3 !p-4 sm:gap-5 sm:!p-5">
            <Avatar name={p.companyName} src={p.logoUrl} size={64} className="sm:!size-20" />
            <div className="min-w-0 flex-1 space-y-2">
              <h1 className="h-display break-words text-2xl sm:text-3xl">{p.companyName}</h1>
              <p className="text-sm text-muted">@{p.handle}{p.followersCount !== undefined && ` · ${compact(p.followersCount)} followers`}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{humanize(p.accountType)}</Badge>
                {p.industry && <Badge>{humanize(p.industry)}</Badge>}
                <PlatformBadges platforms={p.targetPlatforms} />
              </div>
              {p.websiteUrl && <a href={p.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 max-w-full break-all text-sm underline"><Globe className="size-4 shrink-0" />{p.websiteUrl.replace(/^https?:\/\//, "")}</a>}
            </div>
            <div className="w-full empty:hidden sm:ml-auto sm:w-auto [&>button]:min-h-11 [&>button]:w-full sm:[&>button]:w-auto"><FollowButton brandId={p.id} /></div>
          </Card>
          {p.description && <Card className="!p-4 sm:!p-5"><p className="whitespace-pre-wrap text-sm leading-6">{p.description}</p></Card>}
          <Card className="!p-4 sm:!p-5"><DefinitionList items={[["Looking for niches", <Tags key="n" values={p.targetNiches} />], ["Countries", p.targetCountries.join(", ")], ["Languages", p.targetLanguages.join(", ")]]} /></Card>
          <BrandSocial brandId={p.id} />
          <PublicReviews kind="brands" id={p.id} />
        </div>
      )}
    </QueryState>
  );
}
