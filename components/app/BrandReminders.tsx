"use client";

import { useMemo } from "react";
import { useTotal } from "@/components/app/common";
import { useReminderSource, type Reminder } from "@/components/app/Reminders";
import { useAuth } from "@/lib/auth";
import { humanize } from "@/lib/format";
import { useApi, useApiMany } from "@/lib/query";
import { ENABLED_PLATFORMS } from "@/lib/social";
import type { Agreement, Application, Campaign, Paged, SocialAccount } from "@/lib/types";

/** The campaigns whose applicants we count; more than this would mean a request per campaign. */
const WATCHED_CAMPAIGNS = 8;

/**
 * The brand's reminders (payment, applicants, disputes, reviews, plan limit, drafts). They are reported from the app shell,
 * not from the dashboard, so the entrance modal and the ticker work on whichever page the brand opens.
 */
export function BrandReminders() {
  const campaigns = useApi<Paged<Campaign>>("/campaigns/mine", { limit: 100 }, { refetchInterval: 120_000 });
  const agreements = useApi<Paged<Agreement>>("/agreements/mine", { limit: 100 }, { refetchInterval: 120_000 });
  const plan = useApi<{ entitlements: { maxActiveCampaigns: number } }>("/plans/me/entitlements");
  const reviews = useTotal("/reviews/pending");

  const all = useMemo(() => campaigns.data?.items ?? [], [campaigns.data]);
  const watched = useMemo(() => all.filter((c) => c.status === "OPEN").slice(0, WATCHED_CAMPAIGNS), [all]);
  const applicants = useApiMany<Paged<Application>>(watched.map((c) => ({ path: `/campaigns/${c.id}/applications`, query: { status: "APPLIED", limit: 1 } })), watched.length > 0);

  const rows = agreements.data?.items ?? [];
  const toPay = rows.filter((a) => a.status === "PENDING_PAYMENT").length;
  const disputed = rows.filter((a) => a.status === "DISPUTED").length;
  const drafts = all.filter((c) => c.status === "DRAFT").length;
  const waiting = watched
    .map((c, i) => ({ campaign: c, count: applicants.data[i]?.pagination.total ?? 0 }))
    .filter((w) => w.count > 0)
    .sort((a, b) => b.count - a.count);
  const waitingTotal = waiting.reduce((n, w) => n + w.count, 0);
  const pendingReviews = reviews.total ?? 0;
  const max = plan.data?.entitlements.maxActiveCampaigns;
  const atLimit = max !== undefined && max >= 0 && all.filter((c) => c.status === "OPEN").length >= max;

  const attention: Reminder[] = [
    { show: toPay > 0, key: "pay", title: "Payment waiting", text: `${toPay} agreement${toPay === 1 ? " is" : "s are"} signed and waiting for your payment`, href: "/agreements", cta: "Pay" },
    { show: waitingTotal > 0, key: "applicants", title: "Applicants waiting", text: `${waitingTotal} applicant${waitingTotal === 1 ? " is" : "s are"} waiting for your decision`, href: waiting[0] ? `/campaigns/${waiting[0].campaign.id}` : "/campaigns", cta: "Review" },
    { show: disputed > 0, key: "disputed", title: "Agreement in dispute", text: `${disputed} agreement${disputed === 1 ? " is" : "s are"} in dispute`, href: "/agreements", cta: "Open" },
    { show: pendingReviews > 0, key: "reviews", title: "Reviews to write", text: `${pendingReviews} collaboration${pendingReviews === 1 ? "" : "s"} waiting for your review`, href: "/reviews", cta: "Write" },
    { show: atLimit, key: "limit", title: "Campaign limit reached", text: `You are using all ${max} open campaigns your plan allows`, href: "/billing", cta: "Upgrade" },
    { show: drafts > 0, key: "drafts", title: "Unpublished drafts", text: `${drafts} draft campaign${drafts === 1 ? "" : "s"} not published yet`, href: "/campaigns", cta: "Finish" },
  ].filter((a) => a.show).map(({ key, title, text, href, cta }) => ({ id: `attention:${key}`, title, text, href, cta }));
  useReminderSource("attention", attention);

  // Connecting is optional for brands: ask only about the platforms they look for creators on, or a connection that broke.
  const { brand } = useAuth();
  const social = useApi<{ accounts: SocialAccount[] }>("/social/accounts", { limit: 100 }, { refetchInterval: 120_000 });
  const accounts = social.data?.accounts;
  const broken = accounts?.some((a) => a.status !== "CONNECTED") ?? false;
  const missing = accounts?.length === 0 ? ENABLED_PLATFORMS.filter((p) => brand?.targetPlatforms.some((t) => t === p)) : [];
  const names = missing.map(humanize).join(" or ");
  useReminderSource("social", broken ? [{
    id: "social-reconnect",
    title: "Your social connection needs attention",
    text: "A connected account stopped working, so creators no longer see it.",
    href: "/social",
    cta: "Reconnect",
  }] : missing.length ? [{
    id: "social-connect",
    title: `Is your brand on ${names}?`,
    text: "Connect it so creators can see it on your profile. This is optional, skip it if you don't have one.",
    href: "/social",
    cta: "Connect",
  }] : []);
  return null;
}
