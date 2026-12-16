"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { MapPin } from "lucide-react";
import { PlatformBadges } from "@/components/app/common";
import { InviteModal } from "@/components/app/InviteModal";
import { PublicReviews } from "@/components/app/reviews";
import { Avatar, Badge, Button, Card, DefinitionList, QueryState, Tags } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { CreatorProfile } from "@/lib/types";

export default function CreatorProfilePage() {
  const { handle } = useParams<{ handle: string }>();
  const { role } = useAuth();
  const [inviting, setInviting] = useState(false);
  const query = useApi<{ profile: CreatorProfile }>(`/creators/${handle}`);

  return (
    <QueryState query={query}>
      {({ profile: p }) => (
        <div className="space-y-6">
          <Card className="flex flex-wrap items-start gap-5">
            <Avatar name={p.displayName} src={p.avatarUrl} size={80} />
            <div className="min-w-0 flex-1 space-y-2">
              <h1 className="h-display text-3xl">{p.displayName}</h1>
              <p className="text-sm text-muted">@{p.handle}</p>
              {(p.city || p.country) && <p className="flex items-center gap-1 text-sm text-muted"><MapPin className="size-4" />{[p.city, p.country].filter(Boolean).join(", ")}</p>}
              <div className="flex flex-wrap items-center gap-2">
                <PlatformBadges platforms={p.platforms} />
                {p.isAvailable ? <Badge tone="green">Available</Badge> : <Badge>Busy</Badge>}
                {!p.openToOffers && <Badge>Not taking offers</Badge>}
              </div>
            </div>
            {role === "BRAND" && <Button onClick={() => setInviting(true)}>Invite to a campaign</Button>}
          </Card>
          {p.bio && <Card><p className="whitespace-pre-wrap text-sm leading-6">{p.bio}</p></Card>}
          <Card className="space-y-3">
            <DefinitionList items={[
              ["Starting rate", p.startingRate ? formatMoney(p.startingRate, p.currency) : "On request"],
              ["Languages", p.languages.join(", ")],
              ["Formats", p.formats.join(", ")],
              ["Niches", <Tags key="n" values={p.niches} />],
            ]} />
          </Card>
          <PublicReviews kind="creators" id={p.id} />
          {inviting && <InviteModal creator={p} onClose={() => setInviting(false)} />}
        </div>
      )}
    </QueryState>
  );
}
