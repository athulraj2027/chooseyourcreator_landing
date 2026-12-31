"use client";

import { useState, type ReactNode } from "react";
import { FileText } from "lucide-react";
import { InviteModal } from "@/components/app/InviteModal";
import { DraftAgreementModal, type DraftRef } from "@/components/app/DraftAgreement";
import { Button, LinkButton, Modal, QueryState, StatusBadge } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { formatMoney, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { Agreement, AgreementDetail, ChatDeals, Conversation, CreatorProfile } from "@/lib/types";

type Step =
  | { name: "list" }
  | { name: "create"; source: DraftRef }
  | { name: "edit"; agreementId: string }
  | { name: "invite" };

/**
 * The agreement button in a chat header. After bargaining, brands draft the agreement
 * from an application or invitation, revise it and view it; creators view. One modal at a time.
 */
export function ChatAgreements({ conversation: c }: { conversation: Conversation }) {
  const { role } = useAuth();
  const isBrand = role === "BRAND";
  const [step, setStep] = useState<Step | null>(null);
  const deals = useApi<ChatDeals>(`/chat/conversations/${c.id}/agreements`, undefined, { enabled: step !== null });
  const list = () => setStep({ name: "list" });
  const close = () => setStep(null);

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
                      ? <Button className="min-h-10" onClick={() => setStep({ name: "create", source: { applicationId: a.id } })}>Create agreement</Button>
                      : <p className="text-xs text-muted">Agree the price and deliverables here; the brand then sends you a draft.</p>}
                  </Item>
                ))}
                {invitations.map((i) => (
                  <Item key={i.id} title={i.campaignTitle} detail={`${humanize(i.targetPlatform)} · ${formatMoney(i.amount, i.currency)}`} status={i.status}>
                    {isBrand
                      ? <Button className="min-h-10" onClick={() => setStep({ name: "create", source: { invitationId: i.id } })}>Create agreement</Button>
                      : i.status === "PENDING"
                        ? <LinkButton href="/my-work?tab=invitations" className="min-h-10">Respond to invitation</LinkButton>
                        : <p className="text-xs text-muted">The brand sends you a draft to approve.</p>}
                  </Item>
                ))}
                {agreements.length + applications.length + invitations.length === 0 && (
                  <p className="text-sm text-muted">
                    {isBrand ? "No agreement yet. Invite this creator to a campaign, then create the agreement once you have agreed the terms." : "No agreement yet."}
                  </p>
                )}
              </div>
            )}
          </QueryState>
        </Modal>
      )}

      {step?.name === "create" && <DraftAgreementModal source={step.source} onClose={list} />}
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
        {isBrand && (a.status === "DRAFT" || (a.status === "PENDING_SIGNATURES" && !a.creatorSignedAt)) && <Button variant="ghost" className="min-h-10" onClick={onEdit}>Revise draft</Button>}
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
  if (query.data && !query.isFetching) return <DraftAgreementModal agreement={query.data.agreement} onClose={onClose} />;
  return (
    <Modal open onClose={onClose} title="Revise the draft" tone="info">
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
