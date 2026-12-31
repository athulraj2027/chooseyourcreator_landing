"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, ChevronDown, RotateCcw, Users } from "lucide-react";
import { MiniLine, StageLine, type LineStep } from "@/components/app/Roadmap";
import { Avatar, Badge, Button, Card, ConfirmModal, Empty, LinkButton, PageHeader, QueryState, SectionTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, humanize } from "@/lib/format";
import { stepLabel, type Journey, type JourneyItem } from "@/lib/journey";
import { useAction, useApi } from "@/lib/query";

const DECISIONS = [
  { action: "APPROVE", label: "Approve", variant: "primary" as const },
  { action: "SHORTLIST", label: "Shortlist", variant: "ghost" as const },
  { action: "REJECT", label: "Reject", variant: "danger" as const },
];

export default function CampaignRoadmapPage() {
  const { id } = useParams<{ id: string }>();
  const [run, setRun] = useState(0); // remounting the lines replays the animation
  const [page, setPage] = useState(1);
  const query = useApi<Journey>(`/campaigns/${id}/journey`, { page, limit: 50 }, { refetchInterval: 30_000 });
  return (
    <QueryState query={query}>
      {(d) => {
        const totals: LineStep[] = d.totals.map((t) => ({ key: t.key, label: stepLabel(t.key), count: t.count, state: t.count > 0 ? "done" : "pending" }));
        return (
          <>
            <PageHeader
              title={d.campaign.title}
              subtitle={`Campaign roadmap · needs ${d.campaign.totalCreatorsNeeded} creators`}
              actionsBelow
              actions={
                <>
                  <LinkButton href={`/campaigns/${id}`} variant="ghost"><ArrowLeft className="size-4" /> Campaign</LinkButton>
                  <Button variant="ghost" onClick={() => setRun((r) => r + 1)}><RotateCcw className="size-4" /> Replay</Button>
                </>
              }
            />
            <Card className="mb-6 space-y-3">
              <SectionTitle>Whole campaign</SectionTitle>
              <StageLine key={run} steps={totals} />
            </Card>
            <div className="space-y-3">
              <SectionTitle>Each creator</SectionTitle>
              {d.items.length === 0 && <Empty title="No one yet" text="Creators show up here once they apply or you invite them." icon={<Users className="size-5" />} />}
              {d.items.map((item, i) => <Lane key={`${item.creator.id}-${item.platform}-${run}`} item={item} campaignId={id} defaultOpen={i === 0} />)}
              {d.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between gap-2 text-sm text-muted">
                  <span>Page {page} of {d.pagination.totalPages}</span>
                  <span className="flex gap-2">
                    <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                    <Button size="sm" variant="ghost" disabled={page >= d.pagination.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
                  </span>
                </div>
              )}
            </div>
          </>
        );
      }}
    </QueryState>
  );
}

function Lane({ item, campaignId, defaultOpen }: { item: JourneyItem; campaignId: string; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [decision, setDecision] = useState<(typeof DECISIONS)[number] | null>(null);
  const review = useAction(
    (action: string) => api(`/campaigns/${campaignId}/applications/${item.applicationId}`, { method: "PATCH", body: { action } }),
    { invalidate: ["/campaigns", "/agreements"], success: "Application updated", onSuccess: () => setDecision(null) },
  );
  const steps: LineStep[] = item.steps.map((s) => ({ key: s.key, label: stepLabel(s.key), state: s.state, sub: s.note ?? (s.at ? formatDate(s.at) : undefined) }));
  const at = item.steps.find((s) => s.state === "failed" || s.state === "warning") ?? item.steps.find((s) => s.state === "current");
  const where = item.outcome === "COMPLETED" ? "Finished" : at ? (at.note ?? `Next: ${stepLabel(at.key).toLowerCase()}`) : "In progress";
  const tone = item.outcome === "STOPPED" ? "red" : item.outcome === "DISPUTED" ? "amber" : item.outcome === "COMPLETED" ? "green" : "blue";
  const decidable = !!item.applicationId && (item.applicationStatus === "APPLIED" || item.applicationStatus === "SHORTLISTED");

  return (
    <Card className="space-y-4">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full flex-col gap-3 text-left">
        <span className="flex items-center gap-3">
          <Avatar name={item.creator.displayName} size={40} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{item.creator.displayName}</span>
            <span className="block truncate text-xs text-muted">{humanize(item.platform)}</span>
          </span>
          <Badge tone={tone}>{where}</Badge>
          <ChevronDown className={`size-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
        <span className="block px-1"><MiniLine steps={steps} /></span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line pt-4">
          <StageLine steps={steps} />
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
            {decidable && DECISIONS.filter((x) => !(x.action === "SHORTLIST" && item.applicationStatus === "SHORTLISTED")).map((x) => (
              <Button key={x.action} size="sm" variant={x.variant} onClick={() => setDecision(x)}>{x.label}</Button>
            ))}
            {item.agreementId && <LinkButton href={`/agreements/${item.agreementId}`} size="sm">Open agreement</LinkButton>}
            {item.creator.handle && <LinkButton href={`/creators/${item.creator.handle}`} size="sm">View creator</LinkButton>}
          </div>
        </div>
      )}
      <ConfirmModal
        open={decision !== null}
        onClose={() => setDecision(null)}
        onConfirm={() => decision && review.mutate(decision.action)}
        title={decision ? `${decision.label} ${item.creator.displayName}?` : ""}
        text={decision?.action === "APPROVE" ? "They are confirmed. Create the agreement once you have agreed the terms." : decision?.action === "REJECT" ? "They are told their application was not accepted." : "They stay on your shortlist until you decide."}
        confirmLabel={decision?.label ?? "Confirm"}
        danger={decision?.action === "REJECT"}
        loading={review.isPending}
      />
    </Card>
  );
}
