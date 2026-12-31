"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { MessageButton } from "@/components/app/common";
import { LivePostModal } from "@/components/app/LivePostModal";
import { DraftAgreementModal } from "@/components/app/DraftAgreement";
import { PlatformTermsText } from "@/components/app/PlatformTerms";
import { Avatar, Badge, Button, ConfirmButton, Card, ConfirmModal, DefinitionList, Modal, PageHeader, QueryState, SectionTitle, SelectField, StatusBadge, TextAreaField, TextField } from "@/components/ui";
import { api, ApiError, fieldErrors, newIdempotencyKey } from "@/lib/api";
import { openCheckout, paymentReturnUrl, type GatewayCheckout } from "@/lib/checkout";
import { useAuth } from "@/lib/auth";
import { bpsToPercent, formatDate, formatMoney, formatPaise, humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { startOAuth } from "@/lib/oauth";
import { useAction, useApi } from "@/lib/query";
import { uploadFile } from "@/lib/upload";
import type { AgreementDeliverable, AgreementDetail, Address, PlatformTerms, Submission } from "@/lib/types";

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
  // The brand signs when it sends a draft. Agreements made before drafts have the creator sign first.
  const waitingForCreator = isBrand && !a.creatorSignedAt;
  const open = a.status === "DRAFT" || a.status === "PENDING_SIGNATURES";
  const revisable = isBrand && open && !a.creatorSignedAt;
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [disputing, setDisputing] = useState(false);
  const refresh = ["/agreements", "/finance", "/analytics"];

  const sign = useAction(() => api(`/agreements/${a.id}/sign`, { method: "POST", body: { termsHash: a.termsHash, acceptedTerms: true, acceptedPlatformTerms: true } }), { invalidate: refresh, success: "Signed both agreements" });
  const approve = useAction(() => api(`/agreements/${a.id}/approve`, { method: "POST", body: { termsHash: a.termsHash } }), { invalidate: [...refresh, "/chat", "/campaigns"], success: "Draft approved. Now sign it." });
  const [asking, setAsking] = useState(false);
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

  const pay = useAction(async () => {
    const { checkout } = await api<{ checkout: GatewayCheckout }>(`/finance/agreements/${a.id}/checkout`, { method: "POST", body: { returnUrl: paymentReturnUrl("agreement") }, idempotencyKey: newIdempotencyKey() });
    await openCheckout(checkout);
  });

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
          {a.status === "DRAFT" && (
            <Card className="space-y-3 !border-pop/40 !bg-pop-soft">
              <p className="font-medium">
                {isBrand
                  ? a.changeRequestNote ? "The creator asked for changes" : "Waiting for the creator to approve your draft"
                  : a.changeRequestNote ? "Waiting for the brand to revise the draft" : "Review this draft from the brand"}
              </p>
              {a.changeRequestNote && <p className="whitespace-pre-wrap break-words text-sm">{a.changeRequestNote}</p>}
              {!isBrand && !a.changeRequestNote && (
                <>
                  <p className="text-sm text-muted">The brand has already signed it. Check the terms and deliverables, then approve it or ask for changes.</p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <ConfirmButton loading={approve.isPending} onConfirm={() => approve.mutate(undefined)} confirm={{ title: "Approve this draft?", text: "You agree with these terms and take the place on this campaign. You sign it in the next step.", confirmLabel: "Approve", tone: "success" }}>Approve draft</ConfirmButton>
                    <Button variant="ghost" onClick={() => setAsking(true)}>Ask for changes</Button>
                  </div>
                </>
              )}
              {isBrand && a.changeRequestNote && <Button onClick={() => setEditing(true)}>Revise the draft</Button>}
            </Card>
          )}
          {a.status === "PENDING_SIGNATURES" && (
            <Card className="space-y-3 !border-pop/40 !bg-pop-soft">
              <p className="font-medium">{waitingForCreator ? "Waiting for the creator to sign" : mySigned ? (isBrand ? "Both sides signed" : "Waiting for the brand to countersign") : isBrand ? "The creator has signed. Your turn." : a.brandSignedAt ? "The brand has signed. Sign to finish." : "You sign first. Review the terms, then sign"}</p>
              {waitingForCreator && <p className="text-sm text-muted">{a.brandSignedAt ? "Your signature is on it. We'll let you know as soon as the creator signs." : "The creator signs first, then you countersign. We'll let you know as soon as they have."}</p>}
              {!mySigned && !waitingForCreator && (
                <>
                  <p className="text-sm text-muted">Signing uses your DigiLocker identity and locks these exact terms (fingerprint {a.termsHash.slice(0, 10)}…).</p>
                  <p className="text-sm font-medium">When you sign this, you also sign your agreement with ChooseYourCreator. It is under “Your agreement with ChooseYourCreator” below.</p>
                  {digilocker.isPending ? null : digilocker.data ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge tone="green"><ShieldCheck className="mr-1 size-3" />DigiLocker: {digilocker.data.account.verifiedName}</Badge>
                      <ConfirmButton loading={sign.isPending} onConfirm={() => sign.mutate(undefined)} confirm={{ title: "Sign both agreements?", text: `You sign this agreement with ${isBrand ? "the creator" : "the brand"} and your agreement with ChooseYourCreator, using your DigiLocker identity. Signing is binding.`, confirmLabel: "Sign both", tone: "success" }}>Sign agreement</ConfirmButton>
                    </div>
                  ) : (
                    <Button loading={connectDl.isPending} onClick={() => connectDl.mutate(undefined)}>Connect DigiLocker to sign</Button>
                  )}
                  {!isBrand && <Button variant="ghost" size="sm" className="min-h-10" onClick={() => setAsking(true)}>Ask for changes instead</Button>}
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
            {open && (
              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                {revisable && <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>Revise draft</Button>}
                <Button variant="danger" size="sm" onClick={() => setCancelling(true)}>Cancel agreement</Button>
              </div>
            )}
          </Card>

          <PlatformAgreement a={a} unsigned={open && !mySigned} />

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
            <Row k="Brand" v={a.brandSignedAt ? formatDate(a.brandSignedAt) : "Pending"} />
            <Row k="Creator" v={a.creatorSignedAt ? formatDate(a.creatorSignedAt) : a.status === "DRAFT" ? "After approval" : "Pending"} />
            {a.signatures.map((s) => <p key={s.id} className="text-xs text-muted">{s.legalName} ({humanize(s.signerRole)}) · {formatDate(s.signedAt)}</p>)}
          </Card>
          {isBrand && a.status === "ACTIVE" && <ShippingAddress id={a.id} />}
          {["ACTIVE", "COMPLETED"].includes(a.status) && <Button variant="danger" className="w-full" onClick={() => setDisputing(true)}>Open a dispute</Button>}
          {a.status === "COMPLETED" && <Link href="/reviews" className="btn-primary w-full">Leave a review</Link>}
          {user && <p className="text-center text-[11px] text-muted">Agreement v{a.version}</p>}
        </aside>
      </div>

      {editing && <DraftAgreementModal agreement={a} onClose={() => setEditing(false)} />}
      {asking && <ChangesModal id={a.id} onClose={() => setAsking(false)} />}
      {disputing && <DisputeModal a={a} onClose={() => setDisputing(false)} />}
      <CancelModal a={a} open={cancelling} onClose={() => setCancelling(false)} />
    </>
  );
}

/** The viewer's own agreement with the platform, kept under the same agreement. */
function PlatformAgreement({ a, unsigned }: { a: AgreementDetail; unsigned: boolean }) {
  const [show, setShow] = useState(false);
  const own = a.platformAgreements?.[0];
  // Agreements made before drafts have none stored until the party signs, so show the current wording.
  const current = useApi<{ terms: PlatformTerms }>("/agreements/platform-terms", undefined, { enabled: !own && unsigned });
  const terms = own ?? current.data?.terms;
  if (!terms) return null;
  return (
    <Card className="space-y-3">
      <SectionTitle>Your agreement with ChooseYourCreator</SectionTitle>
      <p className="text-sm text-muted">{terms.acceptedAt ? `Signed by you on ${formatDate(terms.acceptedAt)}.` : "You sign this when you sign the agreement above."}</p>
      <Button variant="ghost" size="sm" className="min-h-10" onClick={() => setShow((x) => !x)}>{show ? "Hide" : "Read agreement"}</Button>
      {show && <PlatformTermsText terms={terms} />}
    </Card>
  );
}

function ChangesModal({ id, onClose }: { id: string; onClose: () => void }) {
  const [note, setNote] = useState("");
  const send = useAction(() => api(`/agreements/${id}/request-changes`, { method: "POST", body: { note: note.trim() } }), { invalidate: ["/agreements", "/chat"], success: "Sent to the brand", onSuccess: onClose });
  return (
    <Modal open onClose={onClose} title="Ask for changes" tone="info" footer={<><Button variant="ghost" onClick={onClose}>Close</Button><Button loading={send.isPending} disabled={note.trim().length < 5} onClick={() => send.mutate(undefined)}>Send</Button></>}>
      <TextAreaField required label="What should change?" rows={4} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} hint="At least 5 characters." />
    </Modal>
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
  const [history, setHistory] = useState(false);
  const active = a.status === "ACTIVE";
  const refresh = ["/agreements", "/analytics"];

  const review = useAction((v: { decision: string; reviewNote?: string }) => api(`/agreements/${a.id}/deliverables/${d.id}/review`, { method: "POST", body: v }), {
    invalidate: refresh, success: "Review sent", onSuccess: () => { setReviewing(null); setNote(""); },
  });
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
        {!isBrand && d.status === "APPROVED" && <Button size="sm" variant="ghost" onClick={() => setLiveOpen(true)}>Add live post</Button>}
        {sub && <Button size="sm" variant="subtle" onClick={() => setHistory(true)}>History</Button>}
      </div>
      {d.status === "SUBMITTED" && d.reviewDueAt && <p className="text-xs text-muted">{isBrand ? "Auto-approves" : "Will auto-approve"} on {formatDate(d.reviewDueAt)} if not reviewed.</p>}

      {submitOpen && <SubmitModal a={a} d={d} onClose={() => setSubmitOpen(false)} />}
      {history && <History a={a} d={d} onClose={() => setHistory(false)} />}
      <Modal open={reviewing !== null} onClose={() => setReviewing(null)} title={reviewing === "REJECT" ? "Reject submission" : "Request changes"} tone={reviewing === "REJECT" ? "danger" : "warning"} footer={<><Button variant="ghost" onClick={() => setReviewing(null)}>Cancel</Button><Button loading={review.isPending} disabled={note.trim().length < 5} onClick={() => reviewing && review.mutate({ decision: reviewing, reviewNote: note.trim() })}>Send</Button></>}>
        <TextAreaField label="What needs to change?" rows={4} value={note} onChange={(e) => setNote(e.target.value)} hint="At least 5 characters. The creator sees this." />
      </Modal>
      {liveOpen && <LivePostModal deliverableId={d.id} invalidate={refresh} onClose={() => setLiveOpen(false)} />}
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
    { invalidate: ["/agreements"], success: "Submitted for review", onSuccess: onClose },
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

// ---- cancel / dispute -------------------------------------------------------------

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
  const open = useAction(() => api(`/agreements/${a.id}/disputes`, { method: "POST", body: { reasonCode: reason, description: text.trim(), evidenceUrls: evidence.trim() ? [evidence.trim()] : [] } }), { invalidate: ["/agreements"], success: "Dispute opened. Pending payouts are on hold while support reviews it.", onSuccess: onClose });
  const f = fieldErrors(open.error);
  return (
    <Modal open onClose={onClose} title="Open a dispute" tone="warning" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" loading={open.isPending} disabled={text.trim().length < 20} onClick={() => open.mutate(undefined)}>Open dispute</Button></>}>
      <div className="space-y-4">
        <p className="text-sm text-muted">Pending and due payments are frozen until support resolves it. Try chatting first.</p>
        <SelectField label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} options={options("disputeReasons")} />
        <TextAreaField label="What happened?" rows={5} value={text} onChange={(e) => setText(e.target.value)} error={f.description} hint="At least 20 characters." />
        <TextField label="Evidence link (optional)" type="url" value={evidence} onChange={(e) => setEvidence(e.target.value)} />
      </div>
    </Modal>
  );
}
