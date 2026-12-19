"use client";

import { useDirty } from "@/lib/useDirty";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { MessageButton } from "@/components/app/common";
import { Avatar, Badge, Button, ConfirmButton, Card, ConfirmModal, DefinitionList, ErrorBox, Modal, PageHeader, QueryState, SectionTitle, SelectField, StatusBadge, TextAreaField, TextField } from "@/components/ui";
import { api, ApiError, fieldErrors, newIdempotencyKey } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { bpsToPercent, formatDate, formatMoney, formatPaise, humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { startOAuth } from "@/lib/oauth";
import { useAction, useApi } from "@/lib/query";
import { uploadFile } from "@/lib/upload";
import type { AgreementDeliverable, AgreementDetail, Address, Submission } from "@/lib/types";

export default function AgreementPage() {
  const { id } = useParams<{ id: string }>();
  const query = useApi<{ agreement: AgreementDetail }>(`/agreements/${id}`);
  return <QueryState query={query}>{({ agreement }) => <Detail a={agreement} />}</QueryState>;
}

function Detail({ a }: { a: AgreementDetail }) {
  const { role, user } = useAuth();
  const { label } = useMeta();
  const isBrand = role === "BRAND";
  const mySigned = isBrand ? a.brandSignedAt : a.creatorSignedAt;
  // The creator signs first; the brand countersigns.
  const waitingForCreator = isBrand && !a.creatorSignedAt;
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [disputing, setDisputing] = useState(false);
  const refresh = ["/agreements", "/finance", "/analytics"];

  const sign = useAction(() => api(`/agreements/${a.id}/sign`, { method: "POST", body: { termsHash: a.termsHash, acceptedTerms: true } }), { invalidate: refresh, success: "Signed" });
  const digilocker = useApi<{ account: { verifiedName: string } }>("/digilocker/me", undefined, { enabled: a.status === "PENDING_SIGNATURES" && !mySigned });
  const connectDl = useAction(() => startOAuth("digilocker"), { silent: false });

  // Returning from the payment page.
  const verifiedOnce = useRef(false);
  const summary = useApi<{ orders: { orderId: string; status: string }[] }>(`/finance/agreements/${a.id}/summary`, undefined, { enabled: a.status === "PENDING_PAYMENT" });
  const verify = useAction((orderId: string) => api(`/finance/orders/${orderId}/verify`, { method: "POST" }), { invalidate: refresh, success: "Payment status updated" });
  const pendingOrder = summary.data?.orders.find((o) => o.status === "PENDING");
  useEffect(() => {
    if (verifiedOnce.current || !pendingOrder || !isBrand) return;
    if (new URLSearchParams(window.location.search).has("paid")) {
      verifiedOnce.current = true;
      verify.mutate(pendingOrder.orderId);
    }
  }, [pendingOrder, isBrand, verify]);

  const pay = useAction(
    () => api<{ checkout: { checkoutUrl?: string } }>(`/finance/agreements/${a.id}/checkout`, { method: "POST", body: { returnUrl: `${window.location.origin}/agreements/${a.id}?paid=1` }, idempotencyKey: newIdempotencyKey() }),
    { onSuccess: ({ checkout }) => checkout.checkoutUrl && (window.location.href = checkout.checkoutUrl) },
  );

  const chatRef = a.origin === "APPLICATION" ? { applicationId: (a as unknown as { sourceId: string }).sourceId } : { invitationId: (a as unknown as { sourceId: string }).sourceId };
  const other = isBrand ? a.creator : a.brand;
  const otherName = isBrand ? a.creator.displayName : a.brand.companyName;
  const otherImg = isBrand ? a.creator.avatarUrl : a.brand.logoUrl;
  const barter = a.compensationType === "BARTER";

  return (
    <>
      <PageHeader
        title={a.campaignTitle}
        subtitle={<span className="flex flex-wrap items-center gap-2">{a.agreementNumber} · <StatusBadge status={a.status} /></span>}
        actions={
          <>
            <MessageButton {...chatRef} />
            <Link href={`/support?agreementId=${a.id}`} className="btn-ghost">Get help</Link>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {/* Next step */}
          {a.status === "PENDING_SIGNATURES" && (
            <Card className="space-y-3 !border-pop/40 !bg-pop-soft">
              <p className="font-medium">{mySigned ? (isBrand ? "Both sides signed" : "Waiting for the brand to countersign") : waitingForCreator ? "Waiting for the creator to sign first" : isBrand ? "The creator has signed. Your turn." : "You sign first. Review the terms, then sign"}</p>
              {!mySigned && waitingForCreator && <p className="text-sm text-muted">The creator signs first, then you countersign. We'll let you know as soon as they have.</p>}
              {!mySigned && !waitingForCreator && (
                <>
                  <p className="text-sm text-muted">Signing uses your DigiLocker identity and locks these exact terms (fingerprint {a.termsHash.slice(0, 10)}…).</p>
                  {digilocker.isPending ? null : digilocker.data ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge tone="green"><ShieldCheck className="mr-1 size-3" />DigiLocker: {digilocker.data.account.verifiedName}</Badge>
                      <ConfirmButton loading={sign.isPending} onConfirm={() => sign.mutate(undefined)} confirm={{ title: "Sign this agreement?", text: "You are agreeing to these exact terms, signed with your DigiLocker identity. Signing is binding.", confirmLabel: "Sign", tone: "success" }}>Sign agreement</ConfirmButton>
                    </div>
                  ) : (
                    <Button loading={connectDl.isPending} onClick={() => connectDl.mutate(undefined)}>Connect DigiLocker to sign</Button>
                  )}
                </>
              )}
            </Card>
          )}
          {a.status === "PENDING_PAYMENT" && (
            <Card className="space-y-3 !border-pop/40 !bg-pop-soft">
              {isBrand ? (
                <>
                  <p className="font-medium">Fund the escrow to start the work</p>
                  <p className="text-sm text-muted">You pay {formatPaise(a.grossAmountPaise, a.currency)}. It's held safely and released to the creator as deliverables are approved.{a.paymentDeadlineAt && ` Pay by ${formatDate(a.paymentDeadlineAt)}.`}</p>
                  <div className="flex flex-wrap gap-2">
                    <ConfirmButton loading={pay.isPending} onConfirm={() => pay.mutate(undefined)} confirm={{ title: "Pay and fund this agreement?", text: `${formatPaise(a.grossAmountPaise, a.currency)} is held in escrow and released to the creator as work is approved.`, confirmLabel: "Continue to payment", tone: "money" }}>Pay {formatPaise(a.grossAmountPaise, a.currency)}</ConfirmButton>
                    {pendingOrder && <Button variant="ghost" loading={verify.isPending} onClick={() => verify.mutate(pendingOrder.orderId)}>I've paid — check status</Button>}
                  </div>
                </>
              ) : (
                <p className="font-medium">Both signed. Waiting for the brand to fund the escrow.</p>
              )}
            </Card>
          )}

          <Card className="space-y-4">
            <SectionTitle>Terms</SectionTitle>
            <DefinitionList
              items={[
                ["Platform", humanize(a.targetPlatform)],
                ["Compensation", barter ? "Barter" : formatMoney(a.agreedAmount, a.currency)],
                ...(barter ? ([["Barter details", a.barterDescription]] as [string, string | null][]) : []),
                ["Payment schedule", label("agreementPaymentSchedules", a.paymentSchedule)],
                ["Usage rights", label("agreementUsageRights", a.usageRights)],
                ["Exclusivity", a.exclusivityDays ? `${a.exclusivityDays} days${a.exclusivityCategory ? ` in ${a.exclusivityCategory}` : ""}` : "None"],
                ["Revisions per deliverable", a.maxRevisions],
                ["Auto-approves after", `${a.autoApproveDays} days without review`],
                ["Runs", `${formatDate(a.startDate)} → ${formatDate(a.endDate)}`],
                ["Sign by", formatDate(a.signByDeadline)],
              ]}
            />
            {a.customClauses && <div><p className="text-xs text-muted">Custom clauses</p><p className="mt-1 whitespace-pre-wrap text-sm">{a.customClauses}</p></div>}
            {a.status === "PENDING_SIGNATURES" && (
              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                {isBrand && <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>Edit terms</Button>}
                <Button variant="danger" size="sm" onClick={() => setCancelling(true)}>Cancel agreement</Button>
              </div>
            )}
          </Card>

          <section>
            <SectionTitle>Deliverables ({a.deliverablesApproved}/{a.deliverablesTotal} approved)</SectionTitle>
            <div className="space-y-3">
              {a.deliverables.map((d) => <Deliverable key={d.id} agreement={a} d={d} isBrand={isBrand} />)}
            </div>
          </section>

          {a.milestones.length > 0 && (
            <Card className="space-y-3">
              <SectionTitle>Payment milestones</SectionTitle>
              <div className="divide-y divide-line text-sm">
                {a.milestones.map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>{m.title} <span className="text-muted">({m.percentage}%)</span></span>
                    <span className="flex items-center gap-3">{formatMoney(m.amount, m.currency)}<StatusBadge status={m.status} /></span>
                  </div>
                ))}
              </div>
            </Card>
          )}
          {(a.disputes?.length ?? 0) > 0 && (
            <Card className="space-y-2">
              <SectionTitle>Disputes</SectionTitle>
              {a.disputes!.map((d) => <div key={d.id} className="text-sm"><StatusBadge status={d.status} /> <span className="ml-2">{humanize(d.reasonCode)} — {d.description}</span></div>)}
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="space-y-3">
            <div className="flex items-center gap-3">
              <Avatar name={otherName} src={otherImg} />
              <div className="min-w-0">
                <p className="text-xs text-muted">{isBrand ? "Creator" : "Brand"}</p>
                <Link href={isBrand ? `/creators/${other.handle}` : `/brands/${other.handle}`} className="block truncate font-medium underline">{otherName}</Link>
              </div>
            </div>
          </Card>
          <Card className="space-y-2 text-sm">
            <SectionTitle>Money</SectionTitle>
            {barter ? <p className="text-muted">Barter — no payment through the platform.</p> : isBrand ? (
              <>
                <Row k="Creator fee" v={formatMoney(a.agreedAmount, a.currency)} />
                <Row k="You pay (escrow)" v={formatPaise(a.grossAmountPaise, a.currency)} bold />
              </>
            ) : (
              <>
                <Row k="Agreed" v={formatMoney(a.agreedAmount, a.currency)} />
                <Row k={`Platform fee (${bpsToPercent(a.commissionBps)})`} v={`− ${formatPaise(a.platformFeePaise, a.currency)}`} />
                <Row k="You receive" v={formatPaise(a.creatorNetPaise, a.currency)} bold />
              </>
            )}
          </Card>
          <Card className="space-y-2 text-sm">
            <SectionTitle>Signatures</SectionTitle>
            <Row k="Creator (signs first)" v={a.creatorSignedAt ? formatDate(a.creatorSignedAt) : "Pending"} />
            <Row k="Brand" v={a.brandSignedAt ? formatDate(a.brandSignedAt) : a.creatorSignedAt ? "Pending" : "After the creator"} />
            {a.signatures.map((s) => <p key={s.id} className="text-xs text-muted">{s.legalName} ({humanize(s.signerRole)}) · {formatDate(s.signedAt)}</p>)}
          </Card>
          {isBrand && a.status === "ACTIVE" && <ShippingAddress id={a.id} />}
          {["ACTIVE", "COMPLETED"].includes(a.status) && <Button variant="danger" className="w-full" onClick={() => setDisputing(true)}>Open a dispute</Button>}
          {a.status === "COMPLETED" && <Link href="/reviews" className="btn-primary w-full">Leave a review</Link>}
          {user && <p className="text-center text-[11px] text-muted">Agreement v{a.version}</p>}
        </aside>
      </div>

      {editing && <TermsModal a={a} onClose={() => setEditing(false)} />}
      {disputing && <DisputeModal a={a} onClose={() => setDisputing(false)} />}
      <CancelModal a={a} open={cancelling} onClose={() => setCancelling(false)} />
    </>
  );
}

function Row({ k, v, bold }: { k: string; v: React.ReactNode; bold?: boolean }) {
  return <div className={`flex justify-between gap-3 ${bold ? "border-t border-line pt-2 font-medium" : ""}`}><span className="text-muted">{k}</span><span>{v}</span></div>;
}

function ShippingAddress({ id }: { id: string }) {
  const q = useApi<{ address: Address }>(`/addresses/agreements/${id}`, undefined, { staleTime: 0 });
  const [show, setShow] = useState(false);
  return (
    <Card className="space-y-2 text-sm">
      <SectionTitle>Shipping address</SectionTitle>
      {!show ? <Button variant="ghost" size="sm" onClick={() => setShow(true)}>Show address</Button> : q.isPending ? <p className="text-muted">Loading…</p> : q.data ? (
        <address className="not-italic text-muted">{q.data.address.recipientName}<br />{q.data.address.line1}{q.data.address.line2 && <>, {q.data.address.line2}</>}<br />{q.data.address.city}, {q.data.address.state} {q.data.address.postalCode}<br />{q.data.address.phone}</address>
      ) : <p className="text-muted">The creator hasn't shared an address.</p>}
    </Card>
  );
}

// ---- deliverables -------------------------------------------------------------------------

function Deliverable({ agreement: a, d, isBrand }: { agreement: AgreementDetail; d: AgreementDeliverable; isBrand: boolean }) {
  const [submitOpen, setSubmitOpen] = useState(false);
  const [reviewing, setReviewing] = useState<null | "REQUEST_CHANGES" | "REJECT">(null);
  const [note, setNote] = useState("");
  const [liveOpen, setLiveOpen] = useState(false);
  const [liveUrl, setLiveUrl] = useState("");
  const [history, setHistory] = useState(false);
  const active = a.status === "ACTIVE";
  const refresh = ["/agreements", "/analytics"];

  const review = useAction((v: { decision: string; reviewNote?: string }) => api(`/agreements/${a.id}/deliverables/${d.id}/review`, { method: "POST", body: v }), {
    invalidate: refresh, success: "Review sent", onSuccess: () => { setReviewing(null); setNote(""); },
  });
  const live = useAction(() => api(`/analytics/deliverables/${d.id}/live-post`, { method: "POST", body: { url: liveUrl.trim() } }), { invalidate: refresh, success: "Post is now being tracked", onSuccess: () => setLiveOpen(false) });
  const sub = d.latestSubmission;

  return (
    <Card className="space-y-3 !p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium">{d.title}</p>
          <p className="text-xs text-muted">{d.format} · due {formatDate(d.dueDate)} · revisions {d.revisionsUsed}/{d.maxRevisions}</p>
        </div>
        <StatusBadge status={d.status} />
      </div>
      {d.instructions && <p className="text-sm text-muted">{d.instructions}</p>}
      {sub && (
        <div className="rounded-lg bg-wash p-3 text-sm">
          <p className="text-xs text-muted">Round {sub.round} · {formatDate(sub.createdAt)}</p>
          {sub.contentUrl && <a href={sub.contentUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all underline">{sub.contentUrl}<ExternalLink className="size-3 shrink-0" /></a>}
          {sub.captionText && <p className="mt-1">{sub.captionText}</p>}
          {sub.reviewNote && <p className="mt-2 text-xs"><span className="text-muted">Review: </span>{humanize(sub.reviewDecision)} — {sub.reviewNote}</p>}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {active && !isBrand && ["PENDING", "CHANGES_REQUESTED"].includes(d.status) && <Button size="sm" onClick={() => setSubmitOpen(true)}>{d.status === "CHANGES_REQUESTED" ? "Resubmit" : "Submit work"}</Button>}
        {active && isBrand && d.status === "SUBMITTED" && (
          <>
            <ConfirmButton size="sm" loading={review.isPending} onConfirm={() => review.mutate({ decision: "APPROVE" })} confirm={{ title: "Approve this work?", text: "Approving accepts the deliverable and moves the payment on. It can't be undone.", confirmLabel: "Approve", tone: "success" }}>Approve</ConfirmButton>
            <Button size="sm" variant="ghost" onClick={() => setReviewing("REQUEST_CHANGES")}>Request changes</Button>
            <Button size="sm" variant="danger" onClick={() => setReviewing("REJECT")}>Reject</Button>
          </>
        )}
        {!isBrand && d.status === "APPROVED" && <Button size="sm" variant="ghost" onClick={() => setLiveOpen(true)}>Add live post link</Button>}
        {sub && <Button size="sm" variant="subtle" onClick={() => setHistory(true)}>History</Button>}
      </div>
      {d.status === "SUBMITTED" && d.reviewDueAt && <p className="text-xs text-muted">{isBrand ? "Auto-approves" : "Will auto-approve"} on {formatDate(d.reviewDueAt)} if not reviewed.</p>}

      {submitOpen && <SubmitModal a={a} d={d} onClose={() => setSubmitOpen(false)} />}
      {history && <History a={a} d={d} onClose={() => setHistory(false)} />}
      <Modal open={reviewing !== null} onClose={() => setReviewing(null)} title={reviewing === "REJECT" ? "Reject submission" : "Request changes"} tone={reviewing === "REJECT" ? "danger" : "warning"} footer={<><Button variant="ghost" onClick={() => setReviewing(null)}>Cancel</Button><Button loading={review.isPending} disabled={note.trim().length < 5} onClick={() => reviewing && review.mutate({ decision: reviewing, reviewNote: note.trim() })}>Send</Button></>}>
        <TextAreaField label="What needs to change?" rows={4} value={note} onChange={(e) => setNote(e.target.value)} hint="At least 5 characters. The creator sees this." />
      </Modal>
      <Modal open={liveOpen} onClose={() => setLiveOpen(false)} title="Add the live post" tone="info" footer={<><Button variant="ghost" onClick={() => setLiveOpen(false)}>Cancel</Button><Button loading={live.isPending} disabled={!liveUrl.trim()} onClick={() => live.mutate(undefined)}>Start tracking</Button></>}>
        <div className="space-y-3 text-sm">
          <p className="text-muted">Paste the link to the published post. We'll track its views and engagement for the brand. It must be on one of your connected accounts.</p>
          <TextField label="Post URL" type="url" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} />
        </div>
      </Modal>
    </Card>
  );
}

function SubmitModal({ a, d, onClose }: { a: AgreementDetail; d: AgreementDeliverable; onClose: () => void }) {
  const { options } = useMeta();
  const [type, setType] = useState("DRAFT_LINK");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [notes, setNotes] = useState("");
  const submit = useAction(
    async () => {
      const upload = type === "DRAFT_FILE" && file ? await uploadFile(file, "DELIVERABLE_SUBMISSION") : null;
      return api(`/agreements/${a.id}/deliverables/${d.id}/submit`, {
        method: "POST",
        body: { submissionType: type, contentUrl: upload ? undefined : url.trim(), contentUploadId: upload?.id, captionText: caption.trim() || undefined, creatorNotes: notes.trim() || undefined },
      });
    },
    { invalidate: ["/agreements"], success: "Submitted for review", onSuccess: onClose, silent: true },
  );
  const f = fieldErrors(submit.error);
  return (
    <Modal open onClose={onClose} tone="success" title={`Submit: ${d.title}`} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={submit.isPending} disabled={type === "DRAFT_FILE" ? !file : !url.trim()} onClick={() => submit.mutate(undefined)}>Submit</Button></>}>
      <div className="space-y-4">
        <SelectField label="What are you sending?" value={type} onChange={(e) => setType(e.target.value)} options={options("deliverableSubmissionTypes")} />
        {type === "DRAFT_FILE" ? (
          <div className="space-y-1.5"><label className="text-xs font-medium">File</label><input type="file" accept="video/*,image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm" /></div>
        ) : (
          <TextField label={type === "LIVE_POST_URL" ? "Link to the live post" : "Link to the draft"} type="url" value={url} onChange={(e) => setUrl(e.target.value)} error={f.contentUrl} />
        )}
        <TextAreaField label="Caption (optional)" rows={3} value={caption} onChange={(e) => setCaption(e.target.value)} />
        <TextAreaField label="Notes for the brand (optional)" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        {submit.error && <ErrorBox error={submit.error} />}
      </div>
    </Modal>
  );
}

function History({ a, d, onClose }: { a: AgreementDetail; d: AgreementDeliverable; onClose: () => void }) {
  const q = useApi<{ submissions: Submission[] }>(`/agreements/${a.id}/deliverables/${d.id}/submissions`);
  return (
    <Modal open onClose={onClose} title="Submission history" wide>
      <QueryState query={q}>
        {({ submissions }) => (
          <div className="space-y-3 text-sm">
            {submissions.map((s) => (
              <div key={s.id} className="rounded-lg border border-line p-3">
                <div className="flex justify-between"><span className="font-medium">Round {s.round}</span><StatusBadge status={s.reviewDecision} /></div>
                {s.contentUrl && <a href={s.contentUrl} target="_blank" rel="noopener noreferrer" className="break-all underline">{s.contentUrl}</a>}
                {s.captionText && <p className="mt-1 text-muted">{s.captionText}</p>}
                {s.reviewNote && <p className="mt-1">Review: {s.reviewNote}</p>}
              </div>
            ))}
          </div>
        )}
      </QueryState>
    </Modal>
  );
}

// ---- terms / cancel / dispute -------------------------------------------------------------

function TermsModal({ a, onClose }: { a: AgreementDetail; onClose: () => void }) {
  const { options } = useMeta();
  const [amount, setAmount] = useState(String(a.agreedAmount));
  const [schedule, setSchedule] = useState(a.paymentSchedule);
  const [rights, setRights] = useState(a.usageRights);
  const [exclusivity, setExclusivity] = useState(String(a.exclusivityDays));
  const [revisions, setRevisions] = useState(String(a.maxRevisions));
  const [autoApprove, setAutoApprove] = useState(String(a.autoApproveDays));
  const [clauses, setClauses] = useState(a.customClauses ?? "");
  const dirty = useDirty({ amount, schedule, rights, exclusivity, revisions, autoApprove, clauses });
  const save = useAction(
    () => api(`/agreements/${a.id}/terms`, { method: "PATCH", body: { expectedVersion: a.version, agreedAmount: Number(amount), paymentSchedule: schedule, usageRights: rights, exclusivityDays: Number(exclusivity), maxRevisions: Number(revisions), autoApproveDays: Number(autoApprove), customClauses: clauses.trim() || null } }),
    { invalidate: ["/agreements"], success: "Terms updated — both sides will need to sign again", onSuccess: onClose, silent: true },
  );
  const conflict = save.error instanceof ApiError && save.error.status === 409;
  return (
    <Modal open onClose={onClose} wide title="Edit terms" tone="info" footer={<><Button variant="ghost" onClick={onClose}>Close</Button><Button loading={save.isPending} disabled={!dirty || [amount, exclusivity, revisions, autoApprove].some((x) => x.trim() === "")} onClick={() => save.mutate(undefined)}>Save terms</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={`Agreed amount (${a.currency})`} type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} />
        <SelectField label="Payment schedule" value={schedule} onChange={(e) => setSchedule(e.target.value)} options={options("agreementPaymentSchedules")} />
        <SelectField label="Usage rights" value={rights} onChange={(e) => setRights(e.target.value)} options={options("agreementUsageRights")} />
        <TextField label="Exclusivity (days)" type="number" min={0} max={365} value={exclusivity} onChange={(e) => setExclusivity(e.target.value)} />
        <TextField label="Revisions allowed" type="number" min={0} max={10} value={revisions} onChange={(e) => setRevisions(e.target.value)} />
        <TextField label="Auto-approve after (days)" type="number" min={1} max={30} value={autoApprove} onChange={(e) => setAutoApprove(e.target.value)} />
        <TextAreaField className="sm:col-span-2" label="Custom clauses" rows={4} value={clauses} onChange={(e) => setClauses(e.target.value)} />
      </div>
      {save.error && <div className="mt-4"><ErrorBox error={conflict ? new Error("The agreement changed while you were editing. Close this and reopen it.") : save.error} /></div>}
    </Modal>
  );
}

function CancelModal({ a, open, onClose }: { a: AgreementDetail; open: boolean; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const cancel = useAction(() => api(`/agreements/${a.id}/cancel`, { method: "POST", body: { reason: reason.trim() } }), { invalidate: ["/agreements"], success: "Agreement cancelled", onSuccess: onClose });
  return (
    <Modal open={open} onClose={onClose} title="Cancel this agreement?" footer={<><Button variant="ghost" onClick={onClose}>Keep it</Button><Button variant="danger" loading={cancel.isPending} disabled={reason.trim().length < 3} onClick={() => cancel.mutate(undefined)}>Cancel agreement</Button></>}>
      <TextAreaField label="Reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
    </Modal>
  );
}

function DisputeModal({ a, onClose }: { a: AgreementDetail; onClose: () => void }) {
  const { options } = useMeta();
  const [reason, setReason] = useState("DELIVERABLE_QUALITY");
  const [text, setText] = useState("");
  const [evidence, setEvidence] = useState("");
  const open = useAction(() => api(`/agreements/${a.id}/disputes`, { method: "POST", body: { reasonCode: reason, description: text.trim(), evidenceUrls: evidence.trim() ? [evidence.trim()] : [] } }), { invalidate: ["/agreements"], success: "Dispute opened. Pending payouts are on hold while support reviews it.", onSuccess: onClose, silent: true });
  const f = fieldErrors(open.error);
  return (
    <Modal open onClose={onClose} title="Open a dispute" tone="warning" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" loading={open.isPending} disabled={text.trim().length < 20} onClick={() => open.mutate(undefined)}>Open dispute</Button></>}>
      <div className="space-y-4">
        <p className="text-sm text-muted">Pending and due payments are frozen until support resolves it. Try chatting first.</p>
        <SelectField label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} options={options("disputeReasons")} />
        <TextAreaField label="What happened?" rows={5} value={text} onChange={(e) => setText(e.target.value)} error={f.description} hint="At least 20 characters." />
        <TextField label="Evidence link (optional)" type="url" value={evidence} onChange={(e) => setEvidence(e.target.value)} />
        {open.error && !Object.keys(f).length && <ErrorBox error={open.error} />}
      </div>
    </Modal>
  );
}
