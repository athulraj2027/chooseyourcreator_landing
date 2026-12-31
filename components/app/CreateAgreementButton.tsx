"use client";

import { useState } from "react";
import { DraftAgreementModal, type DraftRef } from "@/components/app/DraftAgreement";
import { Button, LinkButton } from "@/components/ui";
import { useApi } from "@/lib/query";
import type { Agreement, Paged } from "@/lib/types";

/** For a brand on an application or invitation: draft the agreement, or open the one there already is. */
export function CreateAgreementButton({ campaignId, creatorId, platform, source }: { campaignId: string; creatorId: string; platform: string; source: DraftRef }) {
  const [open, setOpen] = useState(false);
  const query = useApi<Paged<Agreement>>(`/agreements/by-campaign/${campaignId}`, { limit: 100 });
  const existing = query.data?.items.find((a) => a.creator.id === creatorId && a.targetPlatform === platform && a.status !== "CANCELLED" && a.status !== "EXPIRED");
  if (query.isPending) return null;
  if (existing) return <LinkButton href={`/agreements/${existing.id}`} variant="ghost" size="sm">View agreement</LinkButton>;
  return (
    <>
      <Button size="sm" className="min-h-10" onClick={() => setOpen(true)}>Create agreement</Button>
      {open && <DraftAgreementModal source={source} onClose={() => setOpen(false)} />}
    </>
  );
}
