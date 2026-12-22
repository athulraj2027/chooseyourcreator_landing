"use client";

import { useRouter } from "next/navigation";
import { RoleGate } from "@/components/app/AppShell";
import { Applications, Invitations } from "@/components/app/ParticipationLists";
import { WorkList, type WorkStage } from "@/components/app/WorkList";
import { PageHeader, Tabs } from "@/components/ui";
import { useApi } from "@/lib/query";
import { useTab } from "@/lib/tabs";
import type { Paged } from "@/lib/types";

const TABS = ["applied", "invitations", "active", "done"] as const;
type Tab = (typeof TABS)[number];

const ACTIVE: WorkStage[] = [
  { value: "ACTIVE,PENDING_PAYMENT,DISPUTED", label: "All open work" },
  { value: "ACTIVE", label: "In progress" },
  { value: "PENDING_PAYMENT", label: "Waiting for payment" },
  { value: "DISPUTED", label: "In dispute" },
];
const DONE: WorkStage[] = [
  { value: "COMPLETED,CANCELLED,TERMINATED,EXPIRED,REFUNDED", label: "All finished work" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED,TERMINATED,EXPIRED,REFUNDED", label: "Ended early" },
];

function Toggle({ tab }: { tab: Tab }) {
  const router = useRouter();
  const invites = useApi<Paged<unknown>>("/campaigns/invitations/mine", { status: "PENDING", limit: 1 }, { refetchInterval: 60_000 });
  const go = (id: Tab) => router.replace(`/my-work?tab=${id}`, { scroll: false });
  return (
    <Tabs<Tab>
      value={tab}
      onChange={go}
      tabs={[
        { id: "applied", label: "Applied" },
        { id: "invitations", label: "Invitations", count: invites.data?.pagination.total },
        { id: "active", label: "Active" },
        { id: "done", label: "Done" },
      ]}
    />
  );
}

/** Everything a creator has going on with brands, in four steps: applied, invited, active, done. Driven by `?tab=`. */
export default function MyWorkPage() {
  const tab = useTab(TABS, "applied");
  return (
    <RoleGate role="CREATOR">
      <PageHeader title="My work" subtitle="Your applications, invitations and work, from first contact to done." />
      <Toggle tab={tab} />
      {tab === "applied" && <Applications />}
      {tab === "invitations" && <Invitations />}
      {tab === "active" && <WorkList key="active" stages={ACTIVE} storageKey="my-work-active" />}
      {tab === "done" && <WorkList key="done" stages={DONE} storageKey="my-work-done" emptyTitle="Nothing finished yet" emptyText="Work you complete shows up here." />}
    </RoleGate>
  );
}
