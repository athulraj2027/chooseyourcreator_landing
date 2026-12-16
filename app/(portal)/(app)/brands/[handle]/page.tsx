"use client";

import { useParams } from "next/navigation";
import { Globe } from "lucide-react";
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
          <Card className="flex flex-wrap items-start gap-5">
            <Avatar name={p.companyName} src={p.logoUrl} size={80} />
            <div className="min-w-0 flex-1 space-y-2">
              <h1 className="h-display text-3xl">{p.companyName}</h1>
              <p className="text-sm text-muted">@{p.handle}{p.followersCount !== undefined && ` · ${compact(p.followersCount)} followers`}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{humanize(p.accountType)}</Badge>
                {p.industry && <Badge>{humanize(p.industry)}</Badge>}
                <PlatformBadges platforms={p.targetPlatforms} />
              </div>
              {p.websiteUrl && <a href={p.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm underline"><Globe className="size-4" />{p.websiteUrl.replace(/^https?:\/\//, "")}</a>}
            </div>
            <FollowButton brandId={p.id} />
          </Card>
          {p.description && <Card><p className="whitespace-pre-wrap text-sm leading-6">{p.description}</p></Card>}
          <Card><DefinitionList items={[["Looking for niches", <Tags key="n" values={p.targetNiches} />], ["Countries", p.targetCountries.join(", ")], ["Languages", p.targetLanguages.join(", ")]]} /></Card>
          <PublicReviews kind="brands" id={p.id} />
        </div>
      )}
    </QueryState>
  );
}
