"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarDays, MapPin, Star, Users } from "lucide-react";
import { Avatar, Badge, Button, LinkButton, Modal, StatusBadge, Tags } from "@/components/ui";
import { api } from "@/lib/api";
import { useAnswerRequest, useChatAccess, useRequestMessaging } from "@/lib/chat";
import { useAction } from "@/lib/query";
import { compact, daysUntil, formatBudget, formatDate, formatMoney, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { Agreement, BrandProfile, Campaign, ChatRef, CreatorProfile, Paged } from "@/lib/types";

/** Total row count of a list endpoint, fetched with `limit=1` so it stays cheap. */
export function useTotal(path: string, query: Record<string, string | number | undefined> = {}, enabled = true) {
  const q = useApi<Paged<unknown>>(path, { ...query, limit: 1 }, { enabled });
  return { total: q.data?.pagination.total, loading: q.isPending && enabled };
}

export function PlatformBadges({ platforms }: { platforms: string[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {platforms.map((p) => (
        <Badge key={p} tone="gray">
          {humanize(p)}
        </Badge>
      ))}
    </div>
  );
}

export function CampaignCard({ campaign, href }: { campaign: Campaign; href?: string }) {
  const platforms = campaign.platformQuotas?.map((q) => q.platform) ?? [];
  const left = daysUntil(campaign.applicationDeadline);
  return (
    <Link href={href ?? `/campaigns/${campaign.id}`} className="card lift flex flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {campaign.brand && <Avatar name={campaign.brand.companyName} src={campaign.brand.logoUrl} size={32} />}
          <div className="min-w-0">
            <p className="truncate text-xs text-muted">{campaign.brand?.companyName ?? "Your campaign"}</p>
            <h3 className="truncate font-medium">{campaign.title}</h3>
          </div>
        </div>
        <StatusBadge status={campaign.status} />
      </div>
      <p className="line-clamp-2 text-sm text-muted">{campaign.description}</p>
      <div className="mt-auto space-y-2">
        <p className="text-sm font-medium">
          {campaign.compensationType === "BARTER" ? "Barter" : formatBudget(campaign.budgetMinPerCreator, campaign.budgetMaxPerCreator, campaign.currency)}
          <span className="font-normal text-muted"> / creator</span>
        </p>
        {platforms.length > 0 && <PlatformBadges platforms={platforms} />}
        <div className="flex items-center justify-between text-xs text-muted">
          <span className="flex items-center gap-1">
            <Users className="size-3.5" />
            {campaign.totalCreatorsAccepted}/{campaign.totalCreatorsNeeded} creators
          </span>
          {left !== null && left >= 0 && campaign.status === "OPEN" && (
            <span className="flex items-center gap-1">
              <CalendarDays className="size-3.5" />
              {left === 0 ? "Closes today" : `${left}d left`}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function CreatorCard({ creator, action }: { creator: CreatorProfile; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col gap-3 p-5">
      <Link href={`/creators/${creator.handle}`} className="flex items-center gap-3">
        <Avatar name={creator.displayName} src={creator.avatarUrl} size={48} />
        <div className="min-w-0">
          <p className="truncate font-medium">{creator.displayName}</p>
          <p className="truncate text-xs text-muted">@{creator.handle}</p>
        </div>
        {creator.rating ? (
          <span className="ml-auto flex items-center gap-1 text-sm">
            <Star className="size-3.5 fill-current text-amber-500" />
            {creator.rating.toFixed(1)}
          </span>
        ) : null}
      </Link>
      {creator.bio && <p className="line-clamp-2 text-sm text-muted">{creator.bio}</p>}
      <Tags values={creator.niches.slice(0, 4)} />
      {creator.followers != null && (
        <p className="flex items-center gap-1.5 text-sm">
          <Users className="size-3.5 text-muted" />
          <span className="font-medium">{compact(creator.followers)}</span> <span className="text-muted">followers</span>
          {creator.engagementRate != null && <span className="text-muted">· {creator.engagementRate.toFixed(1)}% engagement</span>}
        </p>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 text-xs text-muted">
        <span className="flex items-center gap-1">
          {(creator.city || creator.country) && <MapPin className="size-3.5" />}
          {[creator.city, creator.country].filter(Boolean).join(", ")}
        </span>
        {creator.startingRate ? <span>From {formatMoney(creator.startingRate, creator.currency)}</span> : null}
      </div>
      <div className="flex items-center justify-between gap-2">
        <PlatformBadges platforms={creator.platforms} />
        {action}
      </div>
    </div>
  );
}

export function BrandCard({ brand, action }: { brand: BrandProfile; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col gap-3 p-5">
      <Link href={`/brands/${brand.handle}`} className="flex items-center gap-3">
        <Avatar name={brand.companyName} src={brand.logoUrl} size={48} />
        <div className="min-w-0">
          <p className="truncate font-medium">{brand.companyName}</p>
          <p className="truncate text-xs text-muted">
            @{brand.handle}
            {brand.industry ? ` · ${humanize(brand.industry)}` : ""}
          </p>
        </div>
      </Link>
      {brand.description && <p className="line-clamp-2 text-sm text-muted">{brand.description}</p>}
      <div className="mt-auto flex items-center justify-between gap-2">
        <span className="text-xs text-muted">{brand.followersCount !== undefined ? `${compact(brand.followersCount)} followers` : ""}</span>
        {action}
      </div>
    </div>
  );
}

export function AgreementRow({ agreement, as }: { agreement: Agreement; as: "CREATOR" | "BRAND" }) {
  const other = as === "BRAND" ? agreement.creator.displayName : agreement.brand.companyName;
  const otherImg = as === "BRAND" ? agreement.creator.avatarUrl : agreement.brand.logoUrl;
  return (
    <Link href={`/agreements/${agreement.id}`} className="card lift flex flex-wrap items-center gap-4 p-4">
      <Avatar name={other} src={otherImg} size={40} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{agreement.campaignTitle}</p>
        <p className="truncate text-xs text-muted">
          {other} · {agreement.agreementNumber} · {humanize(agreement.targetPlatform)}
        </p>
      </div>
      <div className="text-right text-sm">
        <p className="font-medium">{agreement.compensationType === "BARTER" ? "Barter" : formatMoney(agreement.agreedAmount, agreement.currency)}</p>
        <p className="text-xs text-muted">
          {agreement.deliverablesApproved}/{agreement.deliverablesTotal} deliverables · due {formatDate(agreement.endDate)}
        </p>
      </div>
      <StatusBadge status={agreement.status} />
    </Link>
  );
}

/** The grid-view version of AgreementRow. */
export function AgreementCard({ agreement, as }: { agreement: Agreement; as: "CREATOR" | "BRAND" }) {
  const other = as === "BRAND" ? agreement.creator.displayName : agreement.brand.companyName;
  const otherImg = as === "BRAND" ? agreement.creator.avatarUrl : agreement.brand.logoUrl;
  return (
    <Link href={`/agreements/${agreement.id}`} className="card lift flex flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={other} src={otherImg} size={36} />
          <div className="min-w-0">
            <h3 className="truncate font-medium">{agreement.campaignTitle}</h3>
            <p className="truncate text-xs text-muted">{other}</p>
          </div>
        </div>
        <StatusBadge status={agreement.status} />
      </div>
      <p className="text-sm font-medium">{agreement.compensationType === "BARTER" ? "Barter" : formatMoney(agreement.agreedAmount, agreement.currency)}</p>
      <div className="mt-auto space-y-0.5 text-xs text-muted">
        <p>{agreement.agreementNumber} · {humanize(agreement.targetPlatform)}</p>
        <p>{agreement.deliverablesApproved}/{agreement.deliverablesTotal} deliverables · due {formatDate(agreement.endDate)}</p>
      </div>
    </Link>
  );
}

/** Opens (or fetches) the chat for an application or invitation, then goes to it. */
export function useOpenChat() {
  const router = useRouter();
  return useAction(
    (ref: { applicationId?: string; invitationId?: string }) => api<{ conversation: { id: string } }>("/chat/conversations", { method: "POST", body: ref }),
    { onSuccess: ({ conversation }) => router.push(`/messages/${conversation.id}`) },
  );
}

/**
 * The way into a chat from an application or invitation. Messaging needs the other side's approval first, so depending
 * on where that stands this asks, waits, answers or opens the chat.
 */
export function MessageButton({ applicationId, invitationId, label = "Message" }: { applicationId?: string | undefined; invitationId?: string | undefined; label?: string }) {
  const ref: ChatRef = applicationId ? { applicationId } : { invitationId: invitationId! };
  const router = useRouter();
  const open = useOpenChat();
  const ask = useRequestMessaging();
  const [answering, setAnswering] = useState(false);
  const answer = useAnswerRequest(({ conversationId }) => {
    setAnswering(false);
    if (conversationId) router.push(`/messages/${conversationId}`);
  });
  const { data } = useChatAccess(ref);
  if (!data) return null;
  const { access, requestId, conversationId } = data;

  if (access === "OPEN") {
    return <Button variant="ghost" size="sm" loading={open.isPending} onClick={() => open.mutate(ref)}>{label}</Button>;
  }
  if (access === "CLOSED") {
    return conversationId ? <LinkButton href={`/messages/${conversationId}`} size="sm">View messages</LinkButton> : null;
  }
  if (access === "REQUEST_SENT" || access === "REQUEST_DECLINED") {
    return <Button variant="ghost" size="sm" disabled>{access === "REQUEST_SENT" ? "Message request sent" : "Message request declined"}</Button>;
  }
  if (access === "REQUEST_RECEIVED" && requestId) {
    return (
      <>
        <Button size="sm" onClick={() => setAnswering(true)}>Answer message request</Button>
        <Modal
          open={answering}
          onClose={() => setAnswering(false)}
          tone="info"
          title="Message request"
          footer={
            <>
              <Button variant="ghost" disabled={answer.isPending} onClick={() => answer.mutate({ id: requestId, decision: "decline" })}>Decline</Button>
              <Button loading={answer.isPending} onClick={() => answer.mutate({ id: requestId, decision: "approve" })}>Approve</Button>
            </>
          }
        >
          <p className="text-sm text-muted">They would like to message you. If you approve, you can both send messages.</p>
        </Modal>
      </>
    );
  }
  return (
    <Button variant="ghost" size="sm" loading={ask.isPending} onClick={() => ask.mutate(ref)}>
      {access === "DECLINED_BY_YOU" ? "Allow messaging" : "Request to message"}
    </Button>
  );
}
