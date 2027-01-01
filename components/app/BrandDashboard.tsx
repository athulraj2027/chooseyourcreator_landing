"use client";

import { NewCampaignButton } from "@/components/app/NewCampaignButton";
import Link from "next/link";
import { useMemo, useState } from "react";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { ArrowRight, CheckCircle2, Eye, FileSignature, Gauge, Megaphone, PackageCheck, UserCheck, Users } from "lucide-react";
import { ChartCard, ChartEmpty, HBars, Kpi, LineChart, Shares, type BarRow, type Slice } from "@/components/app/charts";
import { AgreementList, DashboardTabs, Deadlines, LeadCard, PLATFORM_COLOR, STATE, agreementColor } from "@/components/app/DashboardParts";
import { DashboardFilterBar } from "@/components/app/DashboardFilters";
import { CampaignCard, useTotal } from "@/components/app/common";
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
import { compact, formatPaise, humanize } from "@/lib/format";
import { useApi, useApiMany } from "@/lib/query";
import type { Agreement, Application, Campaign, Invitation, Paged, Review, TrackedPost } from "@/lib/types";

type Entitlements = { entitlements: { planName: string; maxActiveCampaigns: number; monthlyInviteLimit: number } };
type InvitationPage = Paged<Invitation> & { summary?: Partial<Record<Invitation["status"], number>> };

const CAMPAIGN_STATUS_COLOR: Record<string, string> = { OPEN: STATE.live, DRAFT: STATE.idle, PAUSED: STATE.waiting, FULL: "var(--chart-2)", COMPLETED: STATE.good, CANCELLED: STATE.stopped };

/** The campaigns whose applicants and invitations we count; more than this would mean a request per campaign. */
const WATCHED_CAMPAIGNS = 8;

export function BrandDashboardView() {
  const [filters, setFilters] = useState<DashboardFilters>(DEFAULT_FILTERS);

  const campaignsQ = useApi<Paged<Campaign>>("/campaigns/mine", { limit: 100 });
  const agreementsQ = useApi<Paged<Agreement>>("/agreements/mine", { limit: 100 });
  const postsQ = useApi<Paged<TrackedPost>>("/analytics/posts", { limit: 100 });
  const reviewsQ = useApi<Paged<Review>>("/reviews/mine/received", { limit: 100 });
  const planQ = useApi<Entitlements>("/plans/me/entitlements");
  const followers = useTotal("/followers/mine");
  const recentCampaigns = useApi<Paged<Campaign>>("/campaigns/mine", { limit: 3 });
  const recentAgreements = useApi<Paged<Agreement>>("/agreements/mine", { limit: 4 });

  // Applicants and invitations only exist per campaign, so look at the open ones (most recent first).
  const watched = useMemo(() => (campaignsQ.data?.items ?? []).filter((c) => c.status === "OPEN").slice(0, WATCHED_CAMPAIGNS), [campaignsQ.data]);
  const applicants = useApiMany<Paged<Application>>(watched.map((c) => ({ path: `/campaigns/${c.id}/applications`, query: { status: "APPLIED", limit: 1 } })), watched.length > 0);
  const invitations = useApiMany<InvitationPage>(watched.map((c) => ({ path: `/campaigns/${c.id}/invitations`, query: { limit: 1 } })), watched.length > 0);

  const core = [campaignsQ, agreementsQ];
  const loading = core.some((q) => q.isPending);
  const failed = core.find((q) => q.error);

  const d = useMemo(() => {
    const campaigns = campaignsQ.data?.items ?? [];
    const agreements = agreementsQ.data?.items ?? [];
    const posts = postsQ.data?.items ?? [];
    const reviews = reviewsQ.data?.items ?? [];

    const range = rangeOf(filters);
    const prev = previousRange(range);

    const agreementOk = (a: Agreement) =>
      (!filters.campaign || a.campaignId === filters.campaign) &&
      (!filters.platform || a.targetPlatform === filters.platform) &&
      (!filters.agreementStatus || a.status === filters.agreementStatus) &&
      (!filters.compensation || a.compensationType === filters.compensation);
    const agreementFiltered = !!(filters.campaign || filters.platform || filters.agreementStatus || filters.compensation);
    const okIds = new Set(agreements.filter(agreementOk).map((a) => a.id));
    const byId = new Map(agreements.map((a) => [a.id, a]));
    const campaignOk = (c: Campaign) =>
      (!filters.campaign || c.id === filters.campaign) &&
      (!filters.platform || !!c.platformQuotas?.some((q) => q.platform === filters.platform)) &&
      (!filters.compensation || c.compensationType === filters.compensation);

    const slice = (r: Range) => ({
      campaigns: campaigns.filter((c) => campaignOk(c) && inRange(c.createdAt, r)),
      agreements: agreements.filter((a) => agreementOk(a) && inRange(a.createdAt, r)),
      // Money leaves the brand when an agreement is funded.
      funded: agreements.filter((a) => agreementOk(a) && a.fundedAt && inRange(a.fundedAt, r)),
      posts: posts.filter((p) => (!filters.platform || p.platform === filters.platform) && (!filters.campaign || p.campaignId === filters.campaign) && (!(filters.agreementStatus || filters.compensation) || okIds.has(p.agreementId)) && inRange(p.publishedAt ?? p.lastFetchedAt, r)),
      reviews: reviews.filter((x) => inRange(x.publishedAt ?? x.createdAt, r)),
    });
    const cur = slice(range);
    const before = prev ? slice(prev) : null;

    const spent = (rows: Agreement[]) => sum(rows, (a) => a.grossAmountPaise);
    const views = (rows: TrackedPost[]) => sum(rows, (p) => p.metrics.views);

    const earliest = new Date(
      Math.min(
        Date.now(),
        ...[...cur.campaigns, ...cur.agreements].map((x) => new Date(x.createdAt).getTime()),
        ...cur.funded.map((a) => new Date(a.fundedAt ?? a.createdAt).getTime()),
        ...cur.posts.map((p) => new Date(p.publishedAt ?? p.lastFetchedAt ?? Date.now()).getTime()),
      ),
    );
    const buckets = makeBuckets(range, earliest);
    const labels = buckets.map((b) => b.label);

    const deliverablesTotal = sum(cur.agreements, (a) => a.deliverablesTotal);
    const deliverablesApproved = sum(cur.agreements, (a) => a.deliverablesApproved);
    const ratingCounts = [5, 4, 3, 2, 1].map((n) => ({ n, count: cur.reviews.filter((r) => r.rating === n).length }));
    const rating = cur.reviews.length ? sum(cur.reviews, (r) => r.rating) / cur.reviews.length : null;
    const totalSpent = spent(cur.funded);
    const totalViews = views(cur.posts);
    const sumMetric = (k: "likes" | "comments" | "shares" | "saves") => sum(cur.posts, (p) => p.metrics[k]);
    const platformSpend = sumBy(cur.funded, (a) => a.targetPlatform, (a) => a.grossAmountPaise);
    const campaignSpend = sumBy(cur.funded, (a) => a.campaignTitle, (a) => a.grossAmountPaise);
    const campaignViews = sumBy(cur.posts, (p) => p.campaignTitle, (p) => p.metrics.views ?? 0);
    const creatorViews = sumBy(cur.posts, (p) => byId.get(p.agreementId)?.creator.displayName ?? "Unknown", (p) => p.metrics.views ?? 0);
    const creators = new Set(cur.agreements.map((a) => a.creator.id));
    const openCount = campaigns.filter((c) => c.status === "OPEN").length;

    return {
      cur,
      labels,
      spent: totalSpent,
      spentChange: before ? delta(totalSpent, spent(before.funded)) : null,
      awaiting: sum(agreements.filter((a) => agreementOk(a) && a.status === "PENDING_PAYMENT"), (a) => a.grossAmountPaise),
      awaitingCount: agreements.filter((a) => agreementOk(a) && a.status === "PENDING_PAYMENT").length,
      campaignsChange: before ? delta(cur.campaigns.length, before.campaigns.length) : null,
      agreementsChange: before ? delta(cur.agreements.length, before.agreements.length) : null,
      viewsTotal: totalViews,
      viewsChange: before ? delta(totalViews, views(before.posts)) : null,
      active: cur.agreements.filter((a) => a.status === "ACTIVE").length,
      completed: cur.agreements.filter((a) => a.status === "COMPLETED").length,
      openCount,
      draftCount: campaigns.filter((c) => c.status === "DRAFT").length,
      creators: creators.size,
      costPerThousand: totalViews > 0 && totalSpent > 0 ? (totalSpent / totalViews) * 1000 : null,
      rating,
      againRate: percent(cur.reviews.filter((r) => r.wouldWorkAgain).length, cur.reviews.length),
      ratingCounts,
      deliverablesTotal,
      deliverablesApproved,
      deliveryRate: percent(deliverablesApproved, deliverablesTotal),
      avgDeal: cur.agreements.length ? sum(cur.agreements, (a) => a.grossAmountPaise) / cur.agreements.length : null,
      signedRate: percent(cur.agreements.filter((a) => a.brandSignedAt && a.creatorSignedAt).length, cur.agreements.length),
      spendSeries: sumByBucket(cur.funded, buckets, (a) => a.fundedAt, (a) => a.grossAmountPaise),
      campaignSeries: sumByBucket(cur.campaigns, buckets, (c) => c.createdAt),
      agreementSeries: sumByBucket(cur.agreements, buckets, (a) => a.createdAt),
      postSeries: sumByBucket(cur.posts, buckets, (p) => p.publishedAt ?? p.lastFetchedAt),
      viewSeries: sumByBucket(cur.posts, buckets, (p) => p.publishedAt ?? p.lastFetchedAt, (p) => p.metrics.views ?? 0),
      likeSeries: sumByBucket(cur.posts, buckets, (p) => p.publishedAt ?? p.lastFetchedAt, (p) => p.metrics.likes ?? 0),
      statusCounts: [...countBy(cur.agreements, (a) => a.status)].sort((a, b) => b[1] - a[1]),
      campaignStatus: [...countBy(cur.campaigns, (c) => c.status)].sort((a, b) => b[1] - a[1]),
      platformSpend: [...platformSpend].sort((a, b) => b[1] - a[1]),
      topSpend: [...campaignSpend].sort((a, b) => b[1] - a[1]).slice(0, 5),
      topCampaignViews: [...campaignViews].sort((a, b) => b[1] - a[1]).filter(([, v]) => v > 0).slice(0, 5),
      topCreators: [...creatorViews].sort((a, b) => b[1] - a[1]).filter(([, v]) => v > 0).slice(0, 5),
      slots: campaigns
        .filter((c) => campaignOk(c) && (c.status === "OPEN" || c.status === "FULL"))
        .sort((a, b) => b.totalCreatorsNeeded - a.totalCreatorsNeeded)
        .slice(0, 5),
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
        toSign: agreements.filter((a) => a.status === "PENDING_SIGNATURES" && !a.brandSignedAt).length,
        toPay: agreements.filter((a) => a.status === "PENDING_PAYMENT").length,
        disputed: agreements.filter((a) => a.status === "DISPUTED").length,
        drafts: campaigns.filter((c) => c.status === "DRAFT").length,
      },
    };
  }, [filters, campaignsQ.data, agreementsQ.data, postsQ.data, reviewsQ.data]);

  // Applicants waiting and invitation outcomes across the watched (open) campaigns.
  const waiting = watched
    .map((c, i) => ({ campaign: c, count: applicants.data[i]?.pagination.total ?? 0 }))
    .filter((w) => w.count > 0 && (!filters.campaign || w.campaign.id === filters.campaign))
    .sort((a, b) => b.count - a.count);
  const waitingTotal = sum(waiting, (w) => w.count);
  const invite = (k: Invitation["status"][]) =>
    sum(invitations.data.filter((x, i) => x && (!filters.campaign || watched[i]?.id === filters.campaign)), (x) => sum(k, (s) => x?.summary?.[s] ?? 0));
  const inviteParts: Slice[] = [
    { label: "Pending", value: invite(["PENDING"]), color: STATE.waiting },
    { label: "Accepted", value: invite(["ACCEPTED"]), color: STATE.good },
    { label: "Declined", value: invite(["DECLINED"]), color: STATE.stopped },
    { label: "Expired or cancelled", value: invite(["EXPIRED", "CANCELLED"]), color: STATE.idle },
  ];
  const invitesSent = sum(inviteParts, (p) => p.value);
  const answered = inviteParts[1]!.value + inviteParts[2]!.value;

  const plan = planQ.data?.entitlements;
  const unlimited = !plan || plan.maxActiveCampaigns < 0;
  const atLimit = !!plan && !unlimited && d.openCount >= plan.maxActiveCampaigns;

  // Reminders (payment, applicants, disputes, ...) are reported by BrandReminders in the app shell.


  const money = (n: number) => formatPaise(Math.round(n));
  const campaignOptions = (campaignsQ.data?.items ?? []).map((c) => ({ value: c.id, label: c.title }));

  return (
    <div className="space-y-6">
      <DashboardFilterBar value={filters} onChange={setFilters} campaigns={campaignOptions} />

      {failed ? (
        <ErrorBox error={failed.error} onRetry={() => core.forEach((q) => void q.refetch())} />
      ) : loading ? (
        <Loading />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <LeadCard className="lg:col-span-2" label="Spent (funded)" value={money(d.spent)} change={d.spentChange} note={d.awaitingCount ? `${money(d.awaiting)} waiting for payment` : "Nothing waiting for payment"} name="Funded" labels={d.labels} values={d.spendSeries} format={money} empty="No funded agreements in this period." />
            <Deadlines agreements={d.upcoming} as="BRAND" />
          </div>

          <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            <Kpi label="Campaigns created" value={d.cur.campaigns.length} change={d.campaignsChange} hint={`${d.openCount} open, ${d.draftCount} draft`} icon={<Megaphone className="size-4" />} />
            <Kpi label="Agreements" value={d.cur.agreements.length} change={d.agreementsChange} hint={`${d.active} active, ${d.completed} completed`} icon={<FileSignature className="size-4" />} />
            <Kpi label="Post views" value={compact(d.viewsTotal)} change={d.viewsChange} hint={`${d.cur.posts.length} tracked post${d.cur.posts.length === 1 ? "" : "s"}`} icon={<Eye className="size-4" />} />
            <Kpi label="Cost per 1,000 views" value={d.costPerThousand === null ? "—" : money(d.costPerThousand)} hint={d.costPerThousand === null ? "Needs funded agreements and tracked posts" : "Funded spend ÷ views"} icon={<Gauge className="size-4" />} />
            <Kpi label="Creators hired" value={d.creators} hint={d.creators ? `${d.signedRate ?? 0}% of agreements fully signed` : "No agreements in this period"} icon={<UserCheck className="size-4" />} />
            <Kpi label="Applicants waiting" value={waitingTotal} hint={watched.length ? `Across ${watched.length} open campaign${watched.length === 1 ? "" : "s"}` : "No open campaigns"} icon={<Users className="size-4" />} />
            <Kpi label="Delivery progress" value={d.deliveryRate === null ? "—" : `${d.deliveryRate}%`} hint={`${d.deliverablesApproved} of ${d.deliverablesTotal} deliverables approved`} icon={<PackageCheck className="size-4" />} />
            <Kpi label="Open campaigns" value={plan ? `${d.openCount}${unlimited ? "" : ` / ${plan.maxActiveCampaigns}`}` : d.openCount} hint={<>{plan?.planName ?? "Plan"} plan, <Link href="/billing" className="-my-3 inline-block py-3 underline">manage</Link></>} icon={<CheckCircle2 className="size-4" />} />
          </section>

          <DashboardTabs
            tabs={[
              {
                id: "campaigns",
                label: "Campaigns",
                content: (
                  <>
                    <div className="grid gap-4 lg:grid-cols-3">
                      <ChartCard className="lg:col-span-2" title="Campaign activity" subtitle="Campaigns you created, agreements started and posts that went live">
                        {d.cur.campaigns.length + d.cur.agreements.length + d.cur.posts.length > 0 ? (
                          <LineChart
                            labels={d.labels}
                            series={[
                              { name: "Campaigns", values: d.campaignSeries, color: "var(--chart-1)" },
                              { name: "Agreements", values: d.agreementSeries, color: "var(--chart-2)" },
                              { name: "Live posts", values: d.postSeries, color: "var(--chart-3)" },
                            ]}
                          />
                        ) : (
                          <ChartEmpty text="No campaigns, agreements or posts in this period." />
                        )}
                      </ChartCard>
                      <ChartCard title="Agreements by status">
                        {d.statusCounts.length ? <Shares totalLabel="agreements" slices={d.statusCounts.map(([s, n]): Slice => ({ label: humanize(s), value: n, color: agreementColor(s) }))} /> : <ChartEmpty text="No agreements match these filters." />}
                      </ChartCard>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <ChartCard title="Applicants waiting" subtitle="Open campaigns with creators to review">
                        {waiting.length ? <HBars rows={waiting.slice(0, 5).map((w): BarRow => ({ label: w.campaign.title, value: w.count }))} /> : <ChartEmpty text={watched.length ? "Every applicant has an answer." : "No open campaigns."} />}
                      </ChartCard>
                      <ChartCard title="Invitations" subtitle={answered ? `${percent(inviteParts[1]!.value, answered)}% of answered offers were accepted` : "What happened to your offers"}>
                        {invitesSent ? <Shares totalLabel="sent from your open campaigns" slices={inviteParts} /> : <ChartEmpty text="No invitations sent from your open campaigns." />}
                      </ChartCard>
                      <ChartCard title="Creator slots filled" subtitle="Open and full campaigns, accepted of needed">
                        {d.slots.length ? (
                          <List hasDividers edge="outset">
                            {d.slots.map((c) => (
                              <ListItem
                                key={c.id}
                                href={`/campaigns/${c.id}`}
                                label={c.title}
                                description={<ProgressBar label="Slots filled" value={c.totalCreatorsAccepted} max={c.totalCreatorsNeeded || 1} hasValueLabel formatValueLabel={() => `${c.totalCreatorsAccepted} of ${c.totalCreatorsNeeded}`} />}
                              />
                            ))}
                          </List>
                        ) : (
                          <ChartEmpty text="No open campaigns." />
                        )}
                      </ChartCard>
                      <ChartCard title="Campaigns by status" subtitle="Created in this period">
                        {d.campaignStatus.length ? <Shares totalLabel="campaigns" slices={d.campaignStatus.map(([s, n]): Slice => ({ label: humanize(s), value: n, color: CAMPAIGN_STATUS_COLOR[s] ?? STATE.idle }))} /> : <ChartEmpty text="No campaigns created in this period." />}
                      </ChartCard>
                    </div>
                  </>
                ),
              },
              {
                id: "spend",
                label: "Spend",
                content: (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <ChartCard title="Spend by platform" subtitle="Funded in this period, including the platform fee">
                        {d.platformSpend.length ? <Shares totalLabel="funded" format={money} slices={d.platformSpend.map(([p, v]): Slice => ({ label: humanize(p), value: v, color: PLATFORM_COLOR[p] ?? "var(--chart-2)" }))} /> : <ChartEmpty text="No funded agreements in this period." />}
                      </ChartCard>
                      <ChartCard title="Top campaigns by spend" subtitle={d.avgDeal === null ? "Funded in this period" : `Average deal ${money(d.avgDeal)} across ${d.cur.agreements.length} agreement${d.cur.agreements.length === 1 ? "" : "s"}`}>
                        {d.topSpend.length ? <HBars rows={d.topSpend.map(([label, value]): BarRow => ({ label, value }))} format={money} /> : <ChartEmpty text="No funded agreements in this period." />}
                      </ChartCard>
                    </div>
                  </>
                ),
              },
              {
                id: "results",
                label: "Results",
                content: (
                  <>
                    <div className="grid gap-4 lg:grid-cols-3">
                      <ChartCard className="lg:col-span-2" title="Post performance" subtitle="Views and likes of the posts creators published, by publish date">
                        {d.cur.posts.length ? (
                          <LineChart labels={d.labels} format={compact} series={[{ name: "Views", values: d.viewSeries, color: "var(--chart-1)" }, { name: "Likes", values: d.likeSeries, color: "var(--chart-2)" }]} />
                        ) : (
                          <ChartEmpty text="No tracked posts yet. Creators add the live link after you approve a deliverable." />
                        )}
                      </ChartCard>
                      <ChartCard title="Engagement mix" subtitle="Across those posts">
                        {d.engagementMix.some((r) => r.value > 0) ? <HBars rows={d.engagementMix} format={compact} /> : <ChartEmpty text="No engagement recorded yet." />}
                      </ChartCard>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      <ChartCard title="Top creators by views" subtitle="Posts published in this period">
                        {d.topCreators.length ? <HBars rows={d.topCreators.map(([label, value]): BarRow => ({ label, value }))} format={compact} /> : <ChartEmpty text="No post views in this period." />}
                      </ChartCard>
                      <ChartCard title="Top campaigns by views" subtitle="Posts published in this period">
                        {d.topCampaignViews.length ? <HBars rows={d.topCampaignViews.map(([label, value]): BarRow => ({ label, value }))} format={compact} /> : <ChartEmpty text="No post views in this period." />}
                      </ChartCard>
                      <ChartCard className="md:col-span-2 lg:col-span-1" title="Ratings from creators" subtitle={d.rating === null ? undefined : `${d.rating.toFixed(1)} average from ${d.cur.reviews.length} review${d.cur.reviews.length === 1 ? "" : "s"}, ${d.againRate}% would work again`} actions={<Link href="/followers" className="inline-flex min-h-10 shrink-0 items-center text-xs underline">{followers.total ?? "–"} followers</Link>}>
                        {d.cur.reviews.length ? <HBars rows={d.ratingCounts.map((r): BarRow => ({ label: `${r.n} star${r.n === 1 ? "" : "s"}`, value: r.count }))} /> : <ChartEmpty text="No reviews in this period." />}
                      </ChartCard>
                    </div>
                  </>
                ),
              },
            ]}
          />
        </>
      )}

      <section>
        <SectionTitle actions={<Link href="/campaigns" className="inline-flex min-h-10 items-center gap-1 text-xs underline">All campaigns</Link>}>Your campaigns</SectionTitle>
        {recentCampaigns.isPending ? <Loading variant="rows" /> : recentCampaigns.data?.items.length ? (
          <div className="grid gap-3 md:grid-cols-3">{recentCampaigns.data.items.map((c) => <CampaignCard key={c.id} campaign={c} />)}</div>
        ) : (
          <Empty title="Post your first campaign" text="Describe what you need and creators will apply." icon={<Megaphone className="size-5" />} action={<NewCampaignButton />} />
        )}
      </section>
      <section>
        <SectionTitle actions={<Link href="/agreements" className="inline-flex min-h-10 items-center gap-1 text-xs underline">All agreements <ArrowRight className="size-3" /></Link>}>Recent agreements</SectionTitle>
        {recentAgreements.isPending ? <Loading variant="rows" /> : recentAgreements.data?.items.length ? (
          <AgreementList agreements={recentAgreements.data.items} as="BRAND" />
        ) : (
          <p className="text-sm text-muted">Agreements appear when you approve an applicant or a creator accepts your invite.</p>
        )}
      </section>
    </div>
  );
}
