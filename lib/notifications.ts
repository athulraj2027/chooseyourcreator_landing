import type { AppNotification } from "@/lib/types";

/** Where a notification should take the user, or null when it has no page. */
export function notificationTarget(n: AppNotification): string | null {
  const d = n.data ?? {};
  if (typeof d.conversationId === "string") return `/messages/${d.conversationId}`;
  if (typeof d.chatRequestId === "string") return "/messages";
  if (typeof d.agreementId === "string") return `/agreements/${d.agreementId}`;
  if (typeof d.campaignId === "string") return `/campaigns/${d.campaignId}`;
  if (typeof d.ticketId === "string") return `/support/${d.ticketId}`;
  if (d.screen === "profile") return "/settings";
  return null;
}
