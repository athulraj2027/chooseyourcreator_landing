"use client";

import { useState, type ReactNode } from "react";
import { FileText } from "lucide-react";
import { InviteModal } from "@/components/app/InviteModal";
import { TermsModal } from "@/components/app/TermsModal";
import { Button, ConfirmModal, LinkButton, Modal, QueryState, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatMoney, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Agreement, AgreementDetail, ChatDeals, ChatPendingDeal, Conversation, CreatorProfile } from "@/lib/types";

type Step =
  | { name: "list" }
  | { name: "create"; application: ChatPendingDeal }
  | { name: "edit"; agreementId: string }
  | { name: "invite" };

/**
 * The agreement button in a chat header. Brands create (by approving the creator's
 * application, or inviting them), edit and view; creators view. One modal at a time.
 */
export function ChatAgreements({ conversation: c }: { conversation: Conversation }) {
  const { role } = useAuth();
  const isBrand = role === "BRAND";
  const [step, setStep] = useState<Step | null>(null);
  const deals = useApi<ChatDeals>(`/chat/conversations/${c.id}/agreements`, undefined, { enabled: step !== null });
  const list = () => setStep({ name: "list" });
  const close = () => setStep(null);

  const create = useAction(
    (a: ChatPendingDeal) => api(`/campaigns/${a.campaignId}/applications/${a.id}`, { method: "PATCH", body: { action: "APPROVE" } }),
    { invalidate: ["/chat", "/campaigns", "/agreements"], success: "Agreement created", onSuccess: list },
  );

  return (
    <>
      <Button variant="ghost" className="ml-auto min-h-10 shrink-0" onClick={list}>
        <FileText className="size-4" /> Agreement
      </Button>

      {step?.name === "list" && (
        <Modal
          open
          onClose={close}
          title={`Agreements with ${c.counterparty.name}`}
          tone="info"
          footer={
            <>
              <Button variant="ghost" onClick={close}>Close</Button>
              {isBrand && <Button onClick={() => setStep({ name: "invite" })}>Invite to a campaign</Button>}
            </>
          }
        >
          <QueryState query={deals}>
            {({ agreements, applications, invitations }) => (
              <div className="space-y-3">
                {agreements.map((a) => (
                  <AgreementItem key={a.id} a={a} isBrand={isBrand} onEdit={() => setStep({ name: "edit", agreementId: a.id })} />
                ))}
                {applications.map((a) => (
                  <Item key={a.id} title={a.campaignTitle} detail={`${humanize(a.targetPlatform)} · ${formatMoney(a.amount, a.currency)}`} status={a.status}>
                    {isBrand
                      ? <Button className="min-h-10" loading={create.isPending && create.variables?.id === a.id} onClick={() => setStep({ name: "create", application: a })}>Create agreement</Button>
                      : <p className="text-xs text-muted">The agreement is created once the brand approves your application.</p>}
                  </Item>
                ))}
                {invitations.map((i) => (
                  <Item key={i.id} title={i.campaignTitle} detail={`${humanize(i.targetPlatform)} · ${formatMoney(i.amount, i.currency)}`} status={i.status}>
                    {isBrand
                      ? <p className="text-xs text-muted">The agreement is created once the creator accepts your invitation.</p>
                      : <LinkButton href="/my-work?tab=invitations" className="min-h-10">Respond to invitation</LinkButton>}
                  </Item>
                ))}
                {agreements.length + applications.length + invitations.length === 0 && (
                  <p className="text-sm text-muted">
                    {isBrand ? "No agreement yet. Invite this creator to a campaign; the agreement is created when they accept." : "No agreement yet."}
                  </p>
                )}
              </div>
            )}
          </QueryState>
        </Modal>
      )}

      {step?.name === "create" && (
        <ConfirmModal
          open
          onClose={list}
          tone="success"
          title="Create the agreement?"
          text={`This approves the application for ${step.application.campaignTitle} at ${formatMoney(step.application.amount, step.application.currency)} and creates the agreement. You can edit its terms before anyone signs.`}
          confirmLabel="Create agreement"
          loading={create.isPending}
          onConfirm={() => create.mutate(step.application, { onError: list })}
        />
      )}
      {step?.name === "edit" && <EditTerms id={step.agreementId} onClose={list} />}
      {step?.name === "invite" && <Invite handle={c.counterparty.handle} onClose={list} />}
    </>
  );
}

function AgreementItem({ a, isBrand, onEdit }: { a: Agreement; isBrand: boolean; onEdit: () => void }) {
  const amount = a.compensationType === "BARTER" ? "Barter" : formatMoney(a.agreedAmount, a.currency);
  return (
    <Item title={a.campaignTitle} detail={`${a.agreementNumber} · ${amount}`} status={a.status}>
      <div className="grid gap-2 sm:flex">
        <LinkButton href={`/agreements/${a.id}`} className="min-h-10">View agreement</LinkButton>
        {isBrand && a.status === "PENDING_SIGNATURES" && <Button variant="ghost" className="min-h-10" onClick={onEdit}>Edit terms</Button>}
      </div>
    </Item>
  );
}

function Item({ title, detail, status, children }: { title: string; detail: string; status: string; children: ReactNode }) {
  return (
    <div className="space-y-2 rounded-lg border border-line p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words text-sm font-medium">{title}</p>
          <p className="text-xs text-muted">{detail}</p>
        </div>
        <StatusBadge status={status} />
      </div>
      {children}
    </div>
  );
}

function EditTerms({ id, onClose }: { id: string; onClose: () => void }) {
  const query = useApi<{ agreement: AgreementDetail }>(`/agreements/${id}`, undefined, { staleTime: 0 });
  // The form copies the agreement once, so wait for a fresh copy before showing it.
  if (query.data && !query.isFetching) return <TermsModal a={query.data.agreement} onClose={onClose} />;
  return (
    <Modal open onClose={onClose} title="Edit terms" tone="info">
      <QueryState query={query}>{() => <p className="text-sm text-muted">Loading…</p>}</QueryState>
    </Modal>
  );
}

function Invite({ handle, onClose }: { handle: string; onClose: () => void }) {
  const query = useApi<{ profile: CreatorProfile }>(`/creators/${handle}`);
  if (query.data) return <InviteModal creator={query.data.profile} onClose={onClose} />;
  return (
    <Modal open onClose={onClose} title="Invite to a campaign">
      <QueryState query={query}>{() => null}</QueryState>
    </Modal>
  );
}
