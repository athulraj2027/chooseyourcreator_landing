"use client";

import { Avatar } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/query";
import type { Agreement, Paged } from "@/lib/types";
import { useReminderSource, type Reminder } from "./Reminders";

/**
 * Agreements waiting for this user's signature. The creator signs first, then the brand countersigns, so for a
 * brand an agreement only counts once the creator has signed.
 */
export function SignReminders() {
  const { role } = useAuth();
  const query = useApi<Paged<Agreement>>("/agreements/mine", { status: "PENDING_SIGNATURES", sort: "newest", limit: 20 }, { refetchInterval: 60_000 });
  const isBrand = role === "BRAND";
  const reminders: Reminder[] = (query.data?.items ?? [])
    .filter((a) => (isBrand ? a.creatorSignedAt && !a.brandSignedAt : role === "CREATOR" ? !a.creatorSignedAt : false))
    .map((a) => {
      const other = isBrand ? a.creator.displayName : a.brand.companyName;
      return {
        id: `sign:${a.id}`,
        title: isBrand ? "The creator has signed. Your turn." : "Your agreement is ready to sign",
        text: isBrand
          ? `${other} has already signed. Review the terms and countersign so the work can start.`
          : `The creator signs first, then ${other} countersigns. Review the terms and sign with DigiLocker to get things moving.`,
        href: `/agreements/${a.id}`,
        cta: "Go to agreement",
        extra: (
          <div className="flex items-center gap-3 rounded-xl border border-line bg-wash p-3">
            <Avatar name={other} src={isBrand ? a.creator.avatarUrl : a.brand.logoUrl} size={44} />
            <div className="min-w-0">
              <p className="truncate font-medium">{a.campaignTitle}</p>
              <p className="truncate text-xs text-muted">{isBrand ? "Creator" : "Brand"}: {other} · {a.agreementNumber}</p>
            </div>
          </div>
        ),
      };
    });
  useReminderSource("sign", reminders);
  return null;
}
