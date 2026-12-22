"use client";

import { WorkList } from "@/components/app/WorkList";
import { PageHeader } from "@/components/ui";

export default function WorksPage() {
  return (
    <>
      <PageHeader title="Active works" subtitle="Everything you're working on right now: progress, deadlines and payment, with a way into each one." />
      <WorkList />
    </>
  );
}
