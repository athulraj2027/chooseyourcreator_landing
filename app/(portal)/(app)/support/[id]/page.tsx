"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Headset, Send } from "lucide-react";
import { Button, ConfirmModal, PageHeader, QueryState, StatusBadge } from "@/components/ui";
import { api, newIdempotencyKey } from "@/lib/api";
import { cn, formatDateTime, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Ticket } from "@/lib/types";

export default function TicketPage() {
  const { id } = useParams<{ id: string }>();
  const query = useApi<{ ticket: Ticket }>(`/tickets/${id}`, undefined, { refetchInterval: 20_000 });
  return <QueryState query={query}>{({ ticket }) => <Detail t={ticket} />}</QueryState>;
}

function Detail({ t }: { t: Ticket }) {
  const [reply, setReply] = useState("");
  const [closing, setClosing] = useState(false);
  const send = useAction(() => api(`/tickets/${t.id}/messages`, { method: "POST", body: { body: reply.trim() }, idempotencyKey: newIdempotencyKey() }), { invalidate: ["/tickets"], onSuccess: () => setReply("") });
  const close = useAction(() => api(`/tickets/${t.id}/close`, { method: "POST" }), { invalidate: ["/tickets"], success: "Ticket closed", onSuccess: () => setClosing(false) });
  const canReply = t.permissions?.canReply ?? t.status !== "CLOSED";

  return (
    <>
      <PageHeader title={t.subject} subtitle={<span className="flex flex-wrap items-center gap-2">{t.ticketNumber} · {humanize(t.category)} · <StatusBadge status={t.status} /></span>} actions={t.status !== "CLOSED" && <Button variant="ghost" onClick={() => setClosing(true)}>Close ticket</Button>} />
      {t.agreement && <p className="mb-4 text-sm text-muted">About <Link href={`/agreements/${t.agreement.id}`} className="underline">{t.agreement.agreementNumber} — {t.agreement.campaignTitle}</Link></p>}
      <section className="card flex w-full flex-col !p-0">
        <div className="flex items-center gap-3 rounded-t-xl border-b border-line bg-pop-soft px-4 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pop text-white"><Headset className="size-5" /></span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Support team</p>
            <p className="text-xs text-muted">{t.status === "CLOSED" ? "This conversation is closed" : "We reply here"}</p>
          </div>
        </div>

        <ol className="min-h-72 space-y-3 bg-pop-soft/40 px-3 py-4 sm:px-6">
          <Bubble mine body={t.description ?? ""} at={t.createdAt} />
          {t.messages?.filter((m) => !m.isInternal).map((m) => <Bubble key={m.id} mine={m.isMine} body={m.body} at={m.createdAt} />)}
        </ol>

        {canReply ? (
          <form
            className="sticky bottom-0 flex items-end gap-2 rounded-b-xl border-t border-line bg-surface p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]"
            onSubmit={(e) => { e.preventDefault(); if (reply.trim() && !send.isPending) send.mutate(undefined); }}
          >
            <textarea aria-label="Reply" placeholder="Write a reply…" rows={1} value={reply} onChange={(e) => setReply(e.target.value)} className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none rounded-2xl border border-line bg-backdrop px-4 py-2.5 text-base outline-none focus:border-pop sm:text-sm" />
            <Button type="submit" aria-label="Send reply" className="!size-11 shrink-0 !rounded-full !border-pop !bg-pop !p-0 !text-white hover:!bg-pop-dark" loading={send.isPending} disabled={!reply.trim()}><Send className="size-4" /></Button>
          </form>
        ) : <p className="rounded-b-xl border-t border-line bg-wash px-4 py-3 text-center text-xs text-muted">This ticket is closed. Open a new one to continue.</p>}
      </section>
      <ConfirmModal open={closing} onClose={() => setClosing(false)} title="Close this ticket?" text="Closing is final. Open a new ticket if you need more help." confirmLabel="Close ticket" loading={close.isPending} onConfirm={() => close.mutate(undefined)} />
    </>
  );
}

/** One message: yours on the right in violet, the support team's on the left. */
function Bubble({ mine, body, at }: { mine: boolean; body: string; at: string }) {
  return (
    <li className={cn("flex items-end gap-2", mine && "justify-end")}>
      {!mine && <span className="grid size-8 shrink-0 place-items-center rounded-full bg-pop text-white"><Headset className="size-4" /></span>}
      <div className={cn("min-w-0 max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm sm:max-w-[70%]", mine ? "rounded-br-md bg-pop text-white" : "rounded-bl-md border border-line bg-surface")}>
        <p className="whitespace-pre-wrap break-words">{body}</p>
        <p className={cn("mt-1 text-right text-[11px]", mine ? "text-white/75" : "text-muted")}><span className="sr-only">{mine ? "You, " : "Support team, "}</span>{formatDateTime(at)}</p>
      </div>
    </li>
  );
}
