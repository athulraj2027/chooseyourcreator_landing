"use client";

import { useTotal } from "@/components/app/common";
import { useReminderSource, type Reminder } from "@/components/app/Reminders";
import { useApi } from "@/lib/query";
import type { Paged, Payout, SocialAccount, TrackedPost } from "@/lib/types";

/**
 * The creator's reminders (social connection, payouts, invitations, reviews, reconnects). They are reported from the app
 * shell, not from a page, so the entrance modal and the ticker work whichever page the creator opens first.
 */
export function CreatorReminders() {
  const social = useApi<{ accounts: SocialAccount[] }>("/social/accounts", undefined, { refetchInterval: 120_000 });
  const payouts = useApi<Paged<Payout>>("/finance/payouts/mine", { limit: 100 }, { refetchInterval: 120_000 });
  const posts = useApi<Paged<TrackedPost>>("/analytics/posts", { limit: 100 }, { refetchInterval: 120_000 });
  const invites = useTotal("/campaigns/invitations/mine", { status: "PENDING" });
  const reviews = useTotal("/reviews/pending");

  const accounts = social.data?.accounts;
  const none = !!accounts && !accounts.some((a) => a.status === "CONNECTED");
  const hadAny = !!accounts?.length;
  useReminderSource("social", none ? [{
    id: "social-connect",
    title: hadAny ? "Your social connection needs attention" : "No social account connected",
    text: "Brands check your reach before approving you, and campaigns that require a verified account will be closed to you. Connecting is optional, but it improves your chances.",
    href: "/social",
    cta: hadAny ? "Reconnect" : "Connect YouTube",
  }] : []);

  const payoutsNeedingYou = (payouts.data?.items ?? []).filter((p) => p.status === "AWAITING_BANK_ACCOUNT" || p.status === "FAILED").length;
  const pendingInvites = invites.total ?? 0;
  const pendingReviews = reviews.total ?? 0;
  const reconnect = (posts.data?.items ?? []).filter((p) => p.needsReconnect).length + (accounts ?? []).filter((a) => a.status !== "CONNECTED").length;

  const attention: Reminder[] = [
    { show: payoutsNeedingYou > 0, key: "payouts", title: "Payout needs you", text: `${payoutsNeedingYou} payout${payoutsNeedingYou === 1 ? " needs" : "s need"} your bank details or a retry`, href: "/earnings", cta: "Fix" },
    { show: pendingInvites > 0, key: "invites", title: "Invitations waiting", text: `${pendingInvites} pending invitation${pendingInvites === 1 ? "" : "s"} from brands`, href: "/my-work?tab=invitations", cta: "Respond" },
    { show: pendingReviews > 0, key: "reviews", title: "Reviews to write", text: `${pendingReviews} collaboration${pendingReviews === 1 ? "" : "s"} waiting for your review`, href: "/reviews", cta: "Write" },
    { show: reconnect > 0, key: "reconnect", title: "Reconnect an account", text: "A social account or tracked post needs you to reconnect", href: "/social", cta: "Reconnect" },
  ].filter((a) => a.show).map(({ key, title, text, href, cta }) => ({ id: `attention:${key}`, title, text, href, cta }));
  useReminderSource("attention", attention);
  return null;
}
