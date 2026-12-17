"use client";

import Link from "next/link";
import { ArrowRight, Megaphone, TriangleAlert } from "lucide-react";
import { AgreementRow, CampaignCard, useTotal } from "@/components/app/common";
import { Card, Empty, LinkButton, Loading, PageHeader, SectionTitle, Stat } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/query";
import type { Agreement, Campaign, Paged, SocialAccount } from "@/lib/types";

export default function DashboardPage() {
  const { role, name } = useAuth();
  return (
    <>
      <PageHeader
        title={`Hi, ${name.split(" ")[0] ?? name}`}
        subtitle={role === "BRAND" ? "Here's where your campaigns stand." : "Here's what needs your attention."}
        actions={role === "BRAND" ? <LinkButton variant="primary" href="/campaigns/new">New campaign</LinkButton> : <LinkButton variant="primary" href="/campaigns">Find campaigns</LinkButton>}
      />
      {role === "BRAND" ? <BrandDashboard /> : <CreatorDashboard />}
    </>
  );
}

function CreatorDashboard() {
  const active = useTotal("/agreements/mine", { status: "ACTIVE" });
  const toSign = useTotal("/agreements/mine", { status: "PENDING_SIGNATURES" });
  const invites = useTotal("/campaigns/invitations/mine", { status: "PENDING" });
  const apps = useTotal("/campaigns/applications/mine", { status: "APPLIED" });
  const agreements = useApi<Paged<Agreement>>("/agreements/mine", { limit: 4 });
  const campaigns = useApi<Paged<Campaign>>("/campaigns", { limit: 3, sort: "newest" });
  const social = useApi<{ accounts: SocialAccount[] }>("/social/accounts");

  return (
    <div className="space-y-8">
      {social.data && !social.data.accounts.some((a) => a.status === "CONNECTED") && (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="min-w-0 text-sm">
              <p className="font-medium">{social.data.accounts.length ? "Your social connection needs attention" : "No social account connected"}</p>
              <p className="text-muted">Brands check your reach before approving you, and campaigns that require a verified account will be closed to you. Connecting is optional, but it improves your chances.</p>
            </div>
          </div>
          <LinkButton href="/social" variant="primary" className="w-full sm:w-auto">{social.data.accounts.length ? "Reconnect" : "Connect YouTube"}</LinkButton>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Active agreements" value={active.total ?? "–"} />
        <Stat label="Waiting for your signature" value={toSign.total ?? "–"} />
        <Stat label="Pending invitations" value={invites.total ?? "–"} />
        <Stat label="Applications in review" value={apps.total ?? "–"} />
      </div>
      <section>
        <SectionTitle actions={<Link href="/agreements" className="text-xs underline">All agreements</Link>}>Recent agreements</SectionTitle>
        {agreements.isPending ? <Loading variant="rows" /> : agreements.data?.items.length ? (
          <div className="space-y-2.5">{agreements.data.items.map((a) => <AgreementRow key={a.id} agreement={a} as="CREATOR" />)}</div>
        ) : (
          <Empty title="No agreements yet" text="Apply to a campaign or accept an invitation to start one." icon={<Megaphone className="size-5" />} action={<LinkButton href="/campaigns">Find campaigns</LinkButton>} />
        )}
      </section>
      <section>
        <SectionTitle actions={<Link href="/campaigns" className="flex items-center gap-1 text-xs underline">Browse all <ArrowRight className="size-3" /></Link>}>Newest campaigns</SectionTitle>
        {campaigns.isPending ? <Loading variant="rows" /> : <div className="grid gap-3 md:grid-cols-3">{campaigns.data?.items.map((c) => <CampaignCard key={c.id} campaign={c} />)}</div>}
      </section>
    </div>
  );
}

function BrandDashboard() {
  const open = useTotal("/campaigns/mine", { status: "OPEN" });
  const drafts = useTotal("/campaigns/mine", { status: "DRAFT" });
  const active = useTotal("/agreements/mine", { status: "ACTIVE" });
  const toSign = useTotal("/agreements/mine", { status: "PENDING_SIGNATURES" });
  const toPay = useTotal("/agreements/mine", { status: "PENDING_PAYMENT" });
  const reviews = useTotal("/reviews/pending");
  const campaigns = useApi<Paged<Campaign>>("/campaigns/mine", { limit: 3 });
  const agreements = useApi<Paged<Agreement>>("/agreements/mine", { limit: 4 });
  const plan = useApi<{ entitlements: { planName: string } }>("/plans/me/entitlements");

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label="Open campaigns" value={open.total ?? "–"} />
        <Stat label="Drafts" value={drafts.total ?? "–"} />
        <Stat label="Active agreements" value={active.total ?? "–"} />
        <Stat label="Awaiting signatures" value={toSign.total ?? "–"} />
        <Stat label="Awaiting payment" value={toPay.total ?? "–"} />
        <Stat label="Plan" value={plan.data?.entitlements.planName ?? "–"} hint={<Link href="/billing" className="underline">Manage</Link>} />
      </div>
      {(reviews.total ?? 0) > 0 && (
        <Card className="flex items-center gap-3 text-sm">
          <span className="flex-1">You have {reviews.total} completed {reviews.total === 1 ? "collaboration" : "collaborations"} waiting for your review.</span>
          <LinkButton href="/reviews" size="sm" variant="primary">Write reviews</LinkButton>
        </Card>
      )}
      <section>
        <SectionTitle actions={<Link href="/campaigns" className="text-xs underline">All campaigns</Link>}>Your campaigns</SectionTitle>
        {campaigns.isPending ? <Loading variant="rows" /> : campaigns.data?.items.length ? (
          <div className="grid gap-3 md:grid-cols-3">{campaigns.data.items.map((c) => <CampaignCard key={c.id} campaign={c} />)}</div>
        ) : (
          <Empty title="Post your first campaign" text="Describe what you need and creators will apply." icon={<Megaphone className="size-5" />} action={<LinkButton href="/campaigns/new" variant="primary">New campaign</LinkButton>} />
        )}
      </section>
      <section>
        <SectionTitle actions={<Link href="/agreements" className="text-xs underline">All agreements</Link>}>Recent agreements</SectionTitle>
        {agreements.isPending ? <Loading variant="rows" /> : agreements.data?.items.length ? (
          <div className="space-y-2.5">{agreements.data.items.map((a) => <AgreementRow key={a.id} agreement={a} as="BRAND" />)}</div>
        ) : (
          <p className="text-sm text-muted">Agreements appear when you approve an applicant or a creator accepts your invite.</p>
        )}
      </section>
    </div>
  );
}
