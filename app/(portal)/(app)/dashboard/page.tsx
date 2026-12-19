"use client";

import { NewCampaignButton } from "@/components/app/NewCampaignButton";
import { useReminderSource } from "@/components/app/Reminders";
import { BrandDashboardView } from "@/components/app/BrandDashboard";
import { CreatorDashboardView } from "@/components/app/CreatorDashboard";
import { LinkButton, PageHeader } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/query";
import type { SocialAccount } from "@/lib/types";

export default function DashboardPage() {
  const { role, name } = useAuth();
  return (
    <>
      <PageHeader
        title={`Hi, ${name.split(" ")[0] ?? name}`}
        subtitle={role === "BRAND" ? "Here's where your campaigns stand." : "Here's what needs your attention."}
        actions={role === "BRAND" ? <NewCampaignButton /> : <LinkButton variant="primary" href="/campaigns">Find campaigns</LinkButton>}
      />
      {role === "BRAND" ? <BrandDashboardView /> : <CreatorDashboard />}
    </>
  );
}

function CreatorDashboard() {
  const social = useApi<{ accounts: SocialAccount[] }>("/social/accounts");
  const none = !!social.data && !social.data.accounts.some((a) => a.status === "CONNECTED");
  const hadAny = !!social.data?.accounts.length;
  useReminderSource("social", none ? [{
    id: "social-connect",
    title: hadAny ? "Your social connection needs attention" : "No social account connected",
    text: "Brands check your reach before approving you, and campaigns that require a verified account will be closed to you. Connecting is optional, but it improves your chances.",
    href: "/social",
    cta: hadAny ? "Reconnect" : "Connect YouTube",
  }] : []);

  return (
    <div className="space-y-6">
      <CreatorDashboardView />
    </div>
  );
}
