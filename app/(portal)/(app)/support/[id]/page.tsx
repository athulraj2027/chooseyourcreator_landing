"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Button, Card, ConfirmModal, PageHeader, QueryState, StatusBadge, TextAreaField } from "@/components/ui";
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
      <div className="max-w-3xl space-y-3">
        <Card className="!p-4"><p className="text-xs text-muted">You · {formatDateTime(t.createdAt)}</p><p className="mt-1 whitespace-pre-wrap text-sm">{t.description}</p></Card>
        {t.messages?.filter((m) => !m.isInternal).map((m) => (
          <Card key={m.id} className={cn("!p-4", !m.isMine && "!bg-wash")}>
            <p className="text-xs text-muted">{m.isMine ? "You" : "Support team"} · {formatDateTime(m.createdAt)}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm">{m.body}</p>
          </Card>
        ))}
        {canReply ? (
          <Card className="space-y-3 !p-4">
            <TextAreaField label="Reply" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} />
            <div className="flex justify-end"><Button loading={send.isPending} disabled={!reply.trim()} onClick={() => send.mutate(undefined)}>Send reply</Button></div>
          </Card>
        ) : <p className="text-sm text-muted">This ticket is closed. Open a new one to continue.</p>}
      </div>
      <ConfirmModal open={closing} onClose={() => setClosing(false)} title="Close this ticket?" text="Closing is final. Open a new ticket if you need more help." confirmLabel="Close ticket" loading={close.isPending} onConfirm={() => close.mutate(undefined)} />
    </>
  );
}
