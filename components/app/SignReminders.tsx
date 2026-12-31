"use client";

import { Avatar } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/query";
import type { Agreement, Paged } from "@/lib/types";
import { useReminderSource, type Reminder } from "./Reminders";

/**
 * Agreements waiting on this user: a draft to approve or revise, or a signature. The brand signs when it sends a
 * draft; on older agreements the creator signs first and the brand countersigns.
 */
export function SignReminders() {
  const { role } = useAuth();
  const query = useApi<Paged<Agreement>>("/agreements/mine", { status: "DRAFT,PENDING_SIGNATURES", sort: "newest", limit: 20 }, { refetchInterval: 60_000 });
  const isBrand = role === "BRAND";
  const reminders: Reminder[] = (query.data?.items ?? [])
    .filter((a) => {
      // A draft waits for the creator, unless they asked for changes: then it waits for the brand.
      if (a.status === "DRAFT") return isBrand ? a.changeRequestNote !== null : role === "CREATOR" && a.changeRequestNote === null;
      return isBrand ? a.creatorSignedAt && !a.brandSignedAt : role === "CREATOR" && !a.creatorSignedAt;
    })
    .map((a) => {
      const other = isBrand ? a.creator.displayName : a.brand.companyName;
      const draft = a.status === "DRAFT";
      return {
        id: `${draft ? "draft" : "sign"}:${a.id}:${a.changeRequestNote ? "changes" : ""}`,
        title: draft
          ? isBrand ? "The creator asked for changes" : "You have a draft agreement to review"
          : isBrand ? "The creator has signed. Your turn." : "Your agreement is ready to sign",
        text: draft
          ? isBrand ? `${other} wants changes before approving. Revise the draft and send it again.` : `${other} sent you a draft. Approve it or ask for changes.`
          : isBrand
            ? `${other} has already signed. Review the terms and countersign so the work can start.`
            : "Review the terms and sign with DigiLocker. Signing also covers your agreement with ChooseYourCreator.",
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
