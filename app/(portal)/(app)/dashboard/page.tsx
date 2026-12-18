"use client";

import { NewCampaignButton } from "@/components/app/NewCampaignButton";
import { TriangleAlert } from "lucide-react";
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

  return (
    <div className="space-y-6">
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
      <CreatorDashboardView />
    </div>
  );
}
