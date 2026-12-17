"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, BadgeCheck, CheckCircle2, Eye, FileSignature, Gift, HandCoins, Heart, Megaphone, PackageCheck, Star, TriangleAlert, Users, Wallet } from "lucide-react";
import { BarChart, ChartCard, ChartEmpty, Donut, HBars, Kpi, LineChart, StackedBar, chartColor, type BarRow, type Slice } from "@/components/app/charts";
import { DashboardFilterBar } from "@/components/app/DashboardFilters";
import { AgreementRow, CampaignCard, useTotal } from "@/components/app/common";
import { Empty, ErrorBox, LinkButton, Loading, SectionTitle } from "@/components/ui";
import {
  DEFAULT_FILTERS,
  countBy,
  delta,
  inRange,
  makeBuckets,
  percent,
  previousRange,
  rangeOf,
  sum,
  sumBy,
  sumByBucket,
  type DashboardFilters,
  type Range,
} from "@/lib/dashboard";
import { compact, daysUntil, formatDate, formatPaise, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { Agreement, Application, Campaign, Invitation, Paged, Payout, Review, SocialAccount, TrackedPost } from "@/lib/types";

type Affiliate = { referrals: { total: number; rewarded: number; earnedPaise: number } };

const PENDING_PAYOUT = ["QUEUED", "PROCESSING", "AWAITING_BANK_ACCOUNT", "ON_HOLD"];

/** Agreement status to a chart colour: teal while running, green when done, amber while waiting, red when it stopped. */
function statusColor(status: string) {
  if (status === "ACTIVE") return "var(--chart-2)";
  if (status === "COMPLETED") return "var(--chart-6)";
  if (status.startsWith("PENDING")) return "var(--chart-3)";
  if (status === "DISPUTED") return "var(--chart-5)";
  return "var(--chart-4)";
}

const PLATFORM_COLOR: Record<string, string> = { YOUTUBE: "var(--chart-4)", INSTAGRAM: "var(--chart-1)", FACEBOOK: "var(--chart-5)" };

export function CreatorDashboardView() {
  const [filters, setFilters] = useState<DashboardFilters>(DEFAULT_FILTERS);

  const agreementsQ = useApi<Paged<Agreement>>("/agreements/mine", { limit: 100 });
  const payoutsQ = useApi<Paged<Payout>>("/finance/payouts/mine", { limit: 100 });
  const applicationsQ = useApi<Paged<Application>>("/campaigns/applications/mine", { limit: 100 });
  const invitationsQ = useApi<Paged<Invitation>>("/campaigns/invitations/mine", { limit: 100 });
  const postsQ = useApi<Paged<TrackedPost>>("/analytics/posts", { limit: 100 });
  const reviewsQ = useApi<Paged<Review>>("/reviews/mine/received", { limit: 100 });
  const socialQ = useApi<{ accounts: SocialAccount[] }>("/social/accounts");
  const affiliateQ = useApi<Affiliate>("/affiliate/me");
  const pendingReviews = useTotal("/reviews/pending");
  const following = useTotal("/following/mine");
  const newest = useApi<Paged<Campaign>>("/campaigns", { limit: 3, sort: "newest" });
  const recent = useApi<Paged<Agreement>>("/agreements/mine", { limit: 4 });

  const core = [agreementsQ, payoutsQ, applicationsQ, invitationsQ];
  const loading = core.some((q) => q.isPending);
  const failed = core.find((q) => q.error);

  const d = useMemo(() => {
    const agreements = agreementsQ.data?.items ?? [];
    const payouts = payoutsQ.data?.items ?? [];
    const applications = applicationsQ.data?.items ?? [];
    const invitations = invitationsQ.data?.items ?? [];
    const posts = postsQ.data?.items ?? [];
    const reviews = reviewsQ.data?.items ?? [];
    const accounts = (socialQ.data?.accounts ?? []).filter((a) => a.status === "CONNECTED" && (!filters.platform || a.platform === filters.platform));

    const range = rangeOf(filters);
    const prev = previousRange(range);

    const agreementOk = (a: Agreement) => (!filters.platform || a.targetPlatform === filters.platform) && (!filters.agreementStatus || a.status === filters.agreementStatus) && (!filters.compensation || a.compensationType === filters.compensation);
    const agreementFiltered = !!(filters.platform || filters.agreementStatus || filters.compensation);
    const okIds = new Set(agreements.filter(agreementOk).map((a) => a.id));
    const byId = new Map(agreements.map((a) => [a.id, a]));
    const platformOk = (p: string) => !filters.platform || p === filters.platform;

    const slice = (r: Range) => ({
      agreements: agreements.filter((a) => agreementOk(a) && inRange(a.createdAt, r)),
      payouts: payouts.filter((p) => inRange(p.settledAt ?? p.createdAt, r) && (!agreementFiltered || okIds.has(p.agreementId))),
      applications: applications.filter((a) => platformOk(a.targetPlatform) && inRange(a.createdAt, r)),
      invitations: invitations.filter((i) => platformOk(i.targetPlatform) && inRange(i.createdAt, r)),
      posts: posts.filter((p) => platformOk(p.platform) && (!(filters.agreementStatus || filters.compensation) || okIds.has(p.agreementId)) && inRange(p.publishedAt ?? p.lastFetchedAt, r)),
      reviews: reviews.filter((x) => inRange(x.publishedAt ?? x.createdAt, r)),
    });
    const cur = slice(range);
    const before = prev ? slice(prev) : null;

    const earned = (rows: Payout[]) => sum(rows.filter((p) => p.status === "SUCCESS"), (p) => p.netAmountPaise);
    const views = (rows: TrackedPost[]) => sum(rows, (p) => p.metrics.views);

    const earliest = new Date(
      Math.min(
        Date.now(),
        ...[...cur.agreements, ...cur.applications, ...cur.invitations].map((x) => new Date(x.createdAt).getTime()),
        ...cur.payouts.map((p) => new Date(p.settledAt ?? p.createdAt).getTime()),
        ...cur.posts.map((p) => new Date(p.publishedAt ?? p.lastFetchedAt ?? Date.now()).getTime()),
      ),
    );
    const buckets = makeBuckets(range, earliest);
    const labels = buckets.map((b) => b.label);

    const paid = cur.payouts.filter((p) => p.status === "SUCCESS");
    const deliverablesTotal = sum(cur.agreements, (a) => a.deliverablesTotal);
    const deliverablesApproved = sum(cur.agreements, (a) => a.deliverablesApproved);
    const decided = cur.applications.filter((a) => a.status !== "APPLIED" && a.status !== "WITHDRAWN");
    const approvedApps = cur.applications.filter((a) => a.status === "APPROVED");
    const answered = cur.invitations.filter((i) => i.status === "ACCEPTED" || i.status === "DECLINED");
    const ratingCounts = [5, 4, 3, 2, 1].map((n) => ({ n, count: cur.reviews.filter((r) => r.rating === n).length }));
    const rating = cur.reviews.length ? sum(cur.reviews, (r) => r.rating) / cur.reviews.length : null;
    const platformEarnings = sumBy(paid, (p) => byId.get(p.agreementId)?.targetPlatform ?? "OTHER", (p) => p.netAmountPaise);
    const campaignEarnings = sumBy(paid, (p) => byId.get(p.agreementId)?.campaignTitle ?? "Referral rewards", (p) => p.netAmountPaise);
    const sumMetric = (k: "likes" | "comments" | "shares" | "saves") => sum(cur.posts, (p) => p.metrics[k]);

    return {
      cur,
      labels,
      earned: earned(cur.payouts),
      earnedChange: before ? delta(earned(cur.payouts), earned(before.payouts)) : null,
      pending: sum(cur.payouts.filter((p) => PENDING_PAYOUT.includes(p.status)), (p) => p.netAmountPaise),
      pendingCount: cur.payouts.filter((p) => PENDING_PAYOUT.includes(p.status)).length,
      agreementsChange: before ? delta(cur.agreements.length, before.agreements.length) : null,
      applicationsChange: before ? delta(cur.applications.length, before.applications.length) : null,
      viewsTotal: views(cur.posts),
      viewsChange: before ? delta(views(cur.posts), views(before.posts)) : null,
      active: cur.agreements.filter((a) => a.status === "ACTIVE").length,
      completed: cur.agreements.filter((a) => a.status === "COMPLETED").length,
      winRate: percent(approvedApps.length, decided.length),
      followers: sum(accounts, (a) => a.followersCount),
      engagement: accounts.filter((a) => a.engagementRate != null).length ? sum(accounts, (a) => a.engagementRate) / accounts.filter((a) => a.engagementRate != null).length : null,
      accounts,
      rating,
      againRate: percent(cur.reviews.filter((r) => r.wouldWorkAgain).length, cur.reviews.length),
      ratingCounts,
      deliverablesTotal,
      deliverablesApproved,
      deliveryRate: percent(deliverablesApproved, deliverablesTotal),
      avgDeal: cur.agreements.length ? sum(cur.agreements, (a) => a.grossAmountPaise) / cur.agreements.length : null,
      acceptRate: percent(cur.invitations.filter((i) => i.status === "ACCEPTED").length, answered.length),
      earningsSeries: sumByBucket(paid, buckets, (p) => p.settledAt ?? p.createdAt, (p) => p.netAmountPaise),
      applicationSeries: sumByBucket(cur.applications, buckets, (a) => a.createdAt),
      invitationSeries: sumByBucket(cur.invitations, buckets, (i) => i.createdAt),
      agreementSeries: sumByBucket(cur.agreements, buckets, (a) => a.createdAt),
      viewSeries: sumByBucket(cur.posts, buckets, (p) => p.publishedAt ?? p.lastFetchedAt, (p) => p.metrics.views ?? 0),
      likeSeries: sumByBucket(cur.posts, buckets, (p) => p.publishedAt ?? p.lastFetchedAt, (p) => p.metrics.likes ?? 0),
      statusCounts: [...countBy(cur.agreements, (a) => a.status)].sort((a, b) => b[1] - a[1]),
      platformEarnings: [...platformEarnings].sort((a, b) => b[1] - a[1]),
      topCampaigns: [...campaignEarnings].sort((a, b) => b[1] - a[1]).slice(0, 5),
      engagementMix: [
        { label: "Likes", value: sumMetric("likes") },
        { label: "Comments", value: sumMetric("comments") },
        { label: "Shares", value: sumMetric("shares") },
        { label: "Saves", value: sumMetric("saves") },
      ],
      upcoming: agreements
        .filter((a) => agreementOk(a) && a.status === "ACTIVE")
        .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())
        .slice(0, 4),
      attention: {
        toSign: agreements.filter((a) => a.status === "PENDING_SIGNATURES" && !a.creatorSignedAt).length,
        payouts: payouts.filter((p) => p.status === "AWAITING_BANK_ACCOUNT" || p.status === "FAILED").length,
        invites: invitations.filter((i) => i.status === "PENDING").length,
        reconnect: posts.filter((p) => p.needsReconnect).length + (socialQ.data?.accounts ?? []).filter((a) => a.status !== "CONNECTED").length,
      },
    };
  }, [filters, agreementsQ.data, payoutsQ.data, applicationsQ.data, invitationsQ.data, postsQ.data, reviewsQ.data, socialQ.data]);

  const attention = [
    { show: d.attention.toSign > 0, text: `${d.attention.toSign} agreement${d.attention.toSign === 1 ? "" : "s"} waiting for your signature`, href: "/agreements", cta: "Review" },
    { show: d.attention.payouts > 0, text: `${d.attention.payouts} payout${d.attention.payouts === 1 ? " needs" : "s need"} your bank details or a retry`, href: "/earnings", cta: "Fix" },
    { show: d.attention.invites > 0, text: `${d.attention.invites} pending invitation${d.attention.invites === 1 ? "" : "s"} from brands`, href: "/applications?tab=invitations", cta: "Respond" },
    { show: (pendingReviews.total ?? 0) > 0, text: `${pendingReviews.total} collaboration${pendingReviews.total === 1 ? "" : "s"} waiting for your review`, href: "/reviews", cta: "Write" },
    { show: d.attention.reconnect > 0, text: "A social account or tracked post needs you to reconnect", href: "/social", cta: "Reconnect" },
  ].filter((a) => a.show);

  const money = (n: number) => formatPaise(Math.round(n));
  const platformName = (p: string) => (p === "OTHER" ? "Referral & other" : humanize(p));

  return (
    <div className="space-y-6">
      <DashboardFilterBar value={filters} onChange={setFilters} />

      {failed ? (
        <ErrorBox error={failed.error} onRetry={() => core.forEach((q) => void q.refetch())} />
      ) : loading ? (
        <Loading />
      ) : (
        <>
          {attention.length > 0 && (
            <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 sm:p-4" aria-label="Needs your attention">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><TriangleAlert className="size-4 text-amber-600 dark:text-amber-400" /> Needs your attention</p>
              <ul className="divide-y divide-amber-500/20">
                {attention.map((a) => (
                  <li key={a.href + a.cta} className="flex items-center gap-3 py-2 text-sm">
                    <span className="min-w-0 flex-1">{a.text}</span>
                    <Link href={a.href} className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg px-3 font-medium underline">{a.cta} <ArrowRight className="size-3.5" /></Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Earned (paid out)" value={money(d.earned)} change={d.earnedChange} hint={`${money(d.pending)} on its way`} icon={<Wallet className="size-4" />} color="var(--chart-1)" />
            <Kpi label="Agreements" value={d.cur.agreements.length} change={d.agreementsChange} hint={`${d.active} active · ${d.completed} completed`} icon={<FileSignature className="size-4" />} color="var(--chart-2)" />
            <Kpi label="Applications" value={d.cur.applications.length} change={d.applicationsChange} hint={d.winRate === null ? "No decisions yet" : `${d.winRate}% approved`} icon={<Megaphone className="size-4" />} color="var(--chart-3)" />
            <Kpi label="Post views" value={compact(d.viewsTotal)} change={d.viewsChange} hint={`${d.cur.posts.length} tracked post${d.cur.posts.length === 1 ? "" : "s"}`} icon={<Eye className="size-4" />} color="var(--chart-5)" />
            <Kpi label="Followers" value={compact(d.followers)} hint={d.engagement === null ? "Connect an account" : `${d.engagement.toFixed(1)}% avg engagement`} icon={<Users className="size-4" />} color="var(--chart-4)" />
            <Kpi label="Rating" value={d.rating === null ? "—" : d.rating.toFixed(1)} hint={d.rating === null ? "No reviews yet" : `${d.cur.reviews.length} review${d.cur.reviews.length === 1 ? "" : "s"} · ${d.againRate}% would rehire`} icon={<Star className="size-4" />} color="var(--chart-3)" />
            <Kpi label="Delivery progress" value={d.deliveryRate === null ? "—" : `${d.deliveryRate}%`} hint={`${d.deliverablesApproved}/${d.deliverablesTotal} deliverables approved`} icon={<PackageCheck className="size-4" />} color="var(--chart-6)" />
            <Kpi label="Avg deal value" value={d.avgDeal === null ? "—" : money(d.avgDeal)} hint={d.acceptRate === null ? "No invitations answered" : `${d.acceptRate}% of invites accepted`} icon={<HandCoins className="size-4" />} color="var(--chart-1)" />
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <ChartCard className="lg:col-span-2" title="Earnings over time" subtitle="Net amount paid out to you, after the platform fee">
              {d.earned > 0 ? <BarChart labels={d.labels} values={d.earningsSeries} format={money} color="var(--chart-1)" /> : <ChartEmpty text="No payouts in this period." />}
            </ChartCard>
            <ChartCard title="Earnings by platform" subtitle="Paid out in this period">
              {d.platformEarnings.length ? (
                <Donut centerLabel="paid out" format={money} slices={d.platformEarnings.map(([p, v], i): Slice => ({ label: platformName(p), value: v, color: PLATFORM_COLOR[p] ?? chartColor(i + 2) }))} />
              ) : (
                <ChartEmpty text="No payouts in this period." />
              )}
            </ChartCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <ChartCard className="lg:col-span-2" title="Pipeline activity" subtitle="Applications you sent, invitations received and agreements started">
              {d.cur.applications.length + d.cur.invitations.length + d.cur.agreements.length > 0 ? (
                <LineChart
                  labels={d.labels}
                  series={[
                    { name: "Applications", values: d.applicationSeries, color: "var(--chart-1)" },
                    { name: "Invitations", values: d.invitationSeries, color: "var(--chart-2)" },
                    { name: "Agreements", values: d.agreementSeries, color: "var(--chart-3)" },
                  ]}
                />
              ) : (
                <ChartEmpty text="No applications, invitations or agreements in this period." />
              )}
            </ChartCard>
            <ChartCard title="Agreements by status">
              {d.statusCounts.length ? <Donut centerLabel="agreements" slices={d.statusCounts.map(([s, n]): Slice => ({ label: humanize(s), value: n, color: statusColor(s) }))} /> : <ChartEmpty text="No agreements match these filters." />}
            </ChartCard>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <ChartCard title="Application funnel" subtitle="How far your applications get">
              {d.cur.applications.length ? (
                <HBars
                  rows={[
                    { label: "Sent", value: d.cur.applications.filter((a) => a.status !== "WITHDRAWN").length, color: "var(--chart-1)" },
                    { label: "Shortlisted", value: d.cur.applications.filter((a) => a.status === "SHORTLISTED" || a.status === "APPROVED").length, color: "var(--chart-5)" },
                    { label: "Approved", value: d.cur.applications.filter((a) => a.status === "APPROVED").length, color: "var(--chart-6)" },
                    { label: "Rejected", value: d.cur.applications.filter((a) => a.status === "REJECTED").length, color: "var(--chart-4)" },
                  ]}
                />
              ) : (
                <ChartEmpty text="No applications in this period." />
              )}
            </ChartCard>
            <ChartCard title="Invitations" subtitle="What happened to offers from brands">
              <StackedBar
                parts={[
                  { label: "Pending", value: d.cur.invitations.filter((i) => i.status === "PENDING").length, color: "var(--chart-3)" },
                  { label: "Accepted", value: d.cur.invitations.filter((i) => i.status === "ACCEPTED").length, color: "var(--chart-6)" },
                  { label: "Declined", value: d.cur.invitations.filter((i) => i.status === "DECLINED").length, color: "var(--chart-4)" },
                  { label: "Expired / cancelled", value: d.cur.invitations.filter((i) => i.status === "EXPIRED" || i.status === "CANCELLED").length, color: "var(--chart-5)" },
                ]}
              />
            </ChartCard>
            <ChartCard title="Deadlines" subtitle="Your active agreements, soonest first" className="md:col-span-2 lg:col-span-1">
              {d.upcoming.length ? (
                <ul className="space-y-3">
                  {d.upcoming.map((a) => {
                    const left = daysUntil(a.endDate);
                    const pct = a.deliverablesTotal ? Math.round((a.deliverablesApproved / a.deliverablesTotal) * 100) : 0;
                    return (
                      <li key={a.id}>
                        <Link href={`/agreements/${a.id}`} className="block min-h-10 rounded-lg hover:bg-wash">
                          <div className="flex items-baseline justify-between gap-2 text-sm">
                            <span className="min-w-0 truncate font-medium">{a.campaignTitle}</span>
                            <span className={left !== null && left < 0 ? "shrink-0 text-xs text-accent" : "shrink-0 text-xs text-muted"}>{left === null ? "" : left < 0 ? `${-left}d overdue` : left === 0 ? "Due today" : `${left}d left`}</span>
                          </div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-wash ring-1 ring-line"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--chart-2)" }} /></div>
                          <p className="mt-0.5 text-xs text-muted">{a.deliverablesApproved}/{a.deliverablesTotal} deliverables · ends {formatDate(a.endDate)}</p>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <ChartEmpty text="No active agreements." />
              )}
            </ChartCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <ChartCard className="lg:col-span-2" title="Post performance" subtitle="Views and likes of your tracked posts, by publish date">
              {d.cur.posts.length ? (
                <LineChart labels={d.labels} format={compact as (n: number) => string} series={[{ name: "Views", values: d.viewSeries, color: "var(--chart-5)" }, { name: "Likes", values: d.likeSeries, color: "var(--chart-4)" }]} />
              ) : (
                <ChartEmpty text="No tracked posts yet. Add the live link after a deliverable is approved." />
              )}
            </ChartCard>
            <ChartCard title="Engagement mix" subtitle="Across the posts above">
              {d.engagementMix.some((r) => r.value > 0) ? <HBars rows={d.engagementMix.map((r, i): BarRow => ({ ...r, color: chartColor(i + 1) }))} format={compact} /> : <ChartEmpty text="No engagement recorded yet." />}
            </ChartCard>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <ChartCard title="Audience by platform" subtitle="Followers on your connected accounts">
              {d.accounts.length ? (
                <HBars rows={d.accounts.map((a): BarRow => ({ label: `${humanize(a.platform)} · @${a.handle}`, value: a.followersCount ?? 0, color: PLATFORM_COLOR[a.platform] ?? chartColor(0), hint: a.engagementRate != null ? `${a.engagementRate}% engagement` : undefined }))} format={compact} />
              ) : (
                <ChartEmpty text="No connected social account." />
              )}
            </ChartCard>
            <ChartCard title="Top campaigns by earnings" subtitle="Paid out in this period">
              {d.topCampaigns.length ? <HBars rows={d.topCampaigns.map(([label, value], i): BarRow => ({ label, value, color: chartColor(i) }))} format={money} /> : <ChartEmpty text="No payouts in this period." />}
            </ChartCard>
            <ChartCard title="Ratings from brands" subtitle={d.rating === null ? undefined : `${d.rating.toFixed(1)} average from ${d.cur.reviews.length} review${d.cur.reviews.length === 1 ? "" : "s"}`} className="md:col-span-2 lg:col-span-1">
              {d.cur.reviews.length ? <HBars rows={d.ratingCounts.map((r): BarRow => ({ label: `${r.n} star${r.n === 1 ? "" : "s"}`, value: r.count, color: r.n >= 4 ? "var(--chart-6)" : r.n === 3 ? "var(--chart-3)" : "var(--chart-4)" }))} /> : <ChartEmpty text="No reviews in this period." />}
            </ChartCard>
          </div>

          <section aria-label="More numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Invites accepted" value={d.acceptRate === null ? "—" : `${d.acceptRate}%`} hint={`${d.cur.invitations.length} received`} icon={<CheckCircle2 className="size-4" />} color="var(--chart-6)" />
            <Kpi label="Application win rate" value={d.winRate === null ? "—" : `${d.winRate}%`} hint="Approved of decided" icon={<BadgeCheck className="size-4" />} color="var(--chart-5)" />
            <Kpi label="Brands you follow" value={following.total ?? "–"} hint={<Link href="/following?tab=following" className="underline">See brands</Link>} icon={<Heart className="size-4" />} color="var(--chart-4)" />
            <Kpi label="Referral rewards" value={affiliateQ.data ? formatPaise(affiliateQ.data.referrals.earnedPaise) : "–"} hint={affiliateQ.data ? `${affiliateQ.data.referrals.total} referred · ${affiliateQ.data.referrals.rewarded} rewarded` : undefined} icon={<Gift className="size-4" />} color="var(--chart-2)" />
          </section>
        </>
      )}

      <section>
        <SectionTitle actions={<Link href="/agreements" className="text-xs underline">All agreements</Link>}>Recent agreements</SectionTitle>
        {recent.isPending ? <Loading variant="rows" /> : recent.data?.items.length ? (
          <div className="space-y-2.5">{recent.data.items.map((a) => <AgreementRow key={a.id} agreement={a} as="CREATOR" />)}</div>
        ) : (
          <Empty title="No agreements yet" text="Apply to a campaign or accept an invitation to start one." icon={<Megaphone className="size-5" />} action={<LinkButton href="/campaigns">Find campaigns</LinkButton>} />
        )}
      </section>
      <section>
        <SectionTitle actions={<Link href="/campaigns" className="flex items-center gap-1 text-xs underline">Browse all <ArrowRight className="size-3" /></Link>}>Newest campaigns</SectionTitle>
        {newest.isPending ? <Loading variant="rows" /> : <div className="grid gap-3 md:grid-cols-3">{newest.data?.items.map((c) => <CampaignCard key={c.id} campaign={c} />)}</div>}
      </section>
    </div>
  );
}
