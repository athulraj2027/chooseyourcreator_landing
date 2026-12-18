"use client";

import { Lock, Plus } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/query";
import { Button, LinkButton } from "@/components/ui";

type Entitlements = { entitlements: { maxActiveCampaigns: number; freeTrial: { remaining: number } | null } };
type Subscription = { usage?: { activeCampaigns?: number } };

/**
 * Whether the signed-in brand can start another campaign, worked out before the form is opened:
 * on the free plan the free campaigns must not be used up, on a paid plan the active campaigns must be under the plan's limit.
 */
export function useCampaignLimit() {
  const { role } = useAuth();
  const enabled = role === "BRAND";
  const ent = useApi<Entitlements>("/plans/me/entitlements", undefined, { enabled });
  const sub = useApi<Subscription>("/subscriptions/me", undefined, { enabled });
  const e = ent.data?.entitlements;
  const active = sub.data?.usage?.activeCampaigns;
  const freeUsedUp = !!e?.freeTrial && e.freeTrial.remaining <= 0;
  const planFull = !!e && !e.freeTrial && e.maxActiveCampaigns >= 0 && active !== undefined && active >= e.maxActiveCampaigns;
  return {
    reached: freeUsedUp || planFull,
    message: freeUsedUp ? "You've used all your free campaigns. Choose a plan to publish more." : `Your plan allows ${e?.maxActiveCampaigns ?? 0} active campaign(s) and you have reached it. Upgrade to add more.`,
  };
}

/** The "New campaign" button. When the brand's campaign limit is reached it is disabled and says so, with a way to upgrade. */
export function NewCampaignButton({ className }: { className?: string }) {
  const limit = useCampaignLimit();
  if (limit.reached) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled title={limit.message} className={className}>
          <Lock className="size-4" /> Limit reached
        </Button>
        <LinkButton href="/billing" variant="ghost">
          Upgrade plan
        </LinkButton>
      </div>
    );
  }
  return (
    <LinkButton href="/campaigns/new" variant="primary" className={className}>
      <Plus className="size-4" /> New campaign
    </LinkButton>
  );
}
