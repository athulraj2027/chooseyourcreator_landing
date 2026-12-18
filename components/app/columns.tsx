"use client";

import Link from "next/link";
import { PlatformBadges } from "@/components/app/common";
import type { Column } from "@/components/app/dataview";
import { Avatar, StatusBadge } from "@/components/ui";
import { compact, formatBudget, formatDate, formatMoney, humanize } from "@/lib/format";
import type { Agreement, BrandProfile, Campaign, CreatorProfile, Ticket } from "@/lib/types";

/** Table columns for the entities that appear on several pages, so every page shows them the same way. */

export function campaignColumns(): Column<Campaign>[] {
  return [
    {
      key: "campaign",
      header: "Campaign",
      className: "min-w-56",
      cell: (c) => (
        <div className="flex items-center gap-2.5">
          {c.brand && <Avatar name={c.brand.companyName} src={c.brand.logoUrl} size={32} />}
          <div className="min-w-0">
            <Link href={`/campaigns/${c.id}`} className="block max-w-64 truncate font-medium hover:underline">{c.title}</Link>
            <p className="truncate text-xs text-muted">{c.brand?.companyName ?? "Your campaign"}</p>
          </div>
        </div>
      ),
    },
    { key: "status", header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
    { key: "pay", header: "Pay / creator", cell: (c) => <span className="whitespace-nowrap">{c.compensationType === "BARTER" ? "Barter" : formatBudget(c.budgetMinPerCreator, c.budgetMaxPerCreator, c.currency)}</span> },
    { key: "platforms", header: "Platforms", cell: (c) => <PlatformBadges platforms={c.platformQuotas?.map((q) => q.platform) ?? []} /> },
    { key: "creators", header: "Creators", cell: (c) => <span className="whitespace-nowrap">{c.totalCreatorsAccepted}/{c.totalCreatorsNeeded}</span> },
    { key: "deadline", header: "Apply by", cell: (c) => <span className="whitespace-nowrap text-muted">{c.applicationDeadline ? formatDate(c.applicationDeadline) : "–"}</span> },
  ];
}

export function creatorColumns(extra?: { header: string; cell: (c: CreatorProfile) => React.ReactNode }): Column<CreatorProfile>[] {
  const cols: Column<CreatorProfile>[] = [
    {
      key: "creator",
      header: "Creator",
      className: "min-w-48",
      cell: (c) => (
        <Link href={`/creators/${c.handle}`} className="flex items-center gap-2.5">
          <Avatar name={c.displayName} src={c.avatarUrl} size={32} />
          <span className="min-w-0">
            <span className="block max-w-56 truncate font-medium hover:underline">{c.displayName}</span>
            <span className="block truncate text-xs text-muted">@{c.handle}</span>
          </span>
        </Link>
      ),
    },
    { key: "platforms", header: "Platforms", cell: (c) => <PlatformBadges platforms={c.platforms} /> },
    { key: "niches", header: "Niches", cell: (c) => <span className="block max-w-56 truncate text-muted">{c.niches.slice(0, 3).map(humanize).join(", ") || "–"}</span> },
    { key: "location", header: "Location", cell: (c) => <span className="whitespace-nowrap text-muted">{[c.city, c.country].filter(Boolean).join(", ") || "–"}</span> },
    { key: "followers", header: "Followers", align: "right", cell: (c) => (c.followers != null ? compact(c.followers) : "–") },
    { key: "engagement", header: "Engagement", align: "right", cell: (c) => (c.engagementRate != null ? `${c.engagementRate.toFixed(1)}%` : "–") },
    { key: "rating", header: "Rating", align: "right", cell: (c) => (c.rating ? c.rating.toFixed(1) : "–") },
    { key: "rate", header: "From", align: "right", cell: (c) => <span className="whitespace-nowrap">{c.startingRate ? formatMoney(c.startingRate, c.currency) : "–"}</span> },
  ];
  if (extra) cols.push({ key: "extra", header: extra.header, align: "right", cell: extra.cell });
  return cols;
}

export function brandColumns(extra?: { header: string; cell: (b: BrandProfile) => React.ReactNode }): Column<BrandProfile>[] {
  const cols: Column<BrandProfile>[] = [
    {
      key: "brand",
      header: "Brand",
      className: "min-w-48",
      cell: (b) => (
        <Link href={`/brands/${b.handle}`} className="flex items-center gap-2.5">
          <Avatar name={b.companyName} src={b.logoUrl} size={32} />
          <span className="min-w-0">
            <span className="block max-w-56 truncate font-medium hover:underline">{b.companyName}</span>
            <span className="block truncate text-xs text-muted">@{b.handle}</span>
          </span>
        </Link>
      ),
    },
    { key: "industry", header: "Industry", cell: (b) => <span className="whitespace-nowrap text-muted">{b.industry ? humanize(b.industry) : "–"}</span> },
    { key: "about", header: "About", cell: (b) => <span className="block max-w-72 truncate text-muted">{b.description || "–"}</span> },
    { key: "followers", header: "Followers", align: "right", cell: (b) => (b.followersCount !== undefined ? compact(b.followersCount) : "–") },
  ];
  if (extra) cols.push({ key: "extra", header: extra.header, align: "right", cell: extra.cell });
  return cols;
}

export function agreementColumns(as: "CREATOR" | "BRAND"): Column<Agreement>[] {
  return [
    {
      key: "agreement",
      header: "Agreement",
      className: "min-w-56",
      cell: (a) => {
        const other = as === "BRAND" ? a.creator.displayName : a.brand.companyName;
        const img = as === "BRAND" ? a.creator.avatarUrl : a.brand.logoUrl;
        return (
          <div className="flex items-center gap-2.5">
            <Avatar name={other} src={img} size={32} />
            <div className="min-w-0">
              <Link href={`/agreements/${a.id}`} className="block max-w-64 truncate font-medium hover:underline">{a.campaignTitle}</Link>
              <p className="truncate text-xs text-muted">{other} · {a.agreementNumber}</p>
            </div>
          </div>
        );
      },
    },
    { key: "status", header: "Status", cell: (a) => <StatusBadge status={a.status} /> },
    { key: "platform", header: "Platform", cell: (a) => humanize(a.targetPlatform) },
    { key: "amount", header: "Amount", align: "right", cell: (a) => <span className="whitespace-nowrap">{a.compensationType === "BARTER" ? "Barter" : formatMoney(a.agreedAmount, a.currency)}</span> },
    { key: "deliverables", header: "Deliverables", align: "right", cell: (a) => `${a.deliverablesApproved}/${a.deliverablesTotal}` },
    { key: "due", header: "Due", cell: (a) => <span className="whitespace-nowrap text-muted">{formatDate(a.endDate)}</span> },
  ];
}

export function ticketColumns(): Column<Ticket>[] {
  return [
    {
      key: "subject",
      header: "Ticket",
      className: "min-w-56",
      cell: (t) => (
        <div className="min-w-0">
          <Link href={`/support/${t.id}`} className="block max-w-72 truncate font-medium hover:underline">{t.subject}</Link>
          <p className="text-xs text-muted">{t.ticketNumber}</p>
        </div>
      ),
    },
    { key: "category", header: "Category", cell: (t) => humanize(t.category) },
    { key: "status", header: "Status", cell: (t) => <StatusBadge status={t.status} /> },
    { key: "updated", header: "Updated", cell: (t) => <span className="whitespace-nowrap text-muted">{formatDate(t.lastActivityAt)}</span> },
  ];
}
