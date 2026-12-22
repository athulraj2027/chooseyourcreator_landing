"use client";

import { NewCampaignButton } from "@/components/app/NewCampaignButton";
import { BrandDashboardView } from "@/components/app/BrandDashboard";
import { CreatorDashboardView } from "@/components/app/CreatorDashboard";
import { LinkButton, PageHeader } from "@/components/ui";
import { useAuth } from "@/lib/auth";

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
  return (
    <div className="space-y-6">
      <CreatorDashboardView />
    </div>
  );
}
