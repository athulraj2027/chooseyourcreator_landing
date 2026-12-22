"use client";

import { useTab } from "@/lib/tabs";
import { RoleGate } from "@/components/app/AppShell";
import { Applications, Invitations } from "@/components/app/ParticipationLists";
import { PageHeader } from "@/components/ui";

export default function ApplicationsPage() {
  const tab = useTab(["applications", "invitations"] as const, "applications");
  return (
    <RoleGate role="CREATOR">
      <PageHeader title={tab === "applications" ? "My applications" : "Invitations"} subtitle={tab === "applications" ? "Campaigns you applied to." : "Brands that invited you to a campaign."} />
      {tab === "applications" ? <Applications /> : <Invitations />}
    </RoleGate>
  );
}
