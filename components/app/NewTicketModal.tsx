"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, ErrorBox, Modal, SelectField, TextAreaField, TextField } from "@/components/ui";
import { api, fieldErrors, newIdempotencyKey } from "@/lib/api";
import { useMeta } from "@/lib/meta";
import { useAction } from "@/lib/query";

/** Opens a support ticket. Mount it only while it is open, so every opening starts with a blank form. */
export function NewTicketModal({ onClose, agreementId: linked }: { onClose: () => void; agreementId?: string | undefined }) {
  const router = useRouter();
  const { options } = useMeta();
  const key = useRef(newIdempotencyKey());
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(linked ? "AGREEMENT" : "OTHER");
  const [priority, setPriority] = useState("MEDIUM");
  const [agreementId, setAgreementId] = useState(linked ?? "");

  const create = useAction(
    () => api<{ ticket: { id: string } }>("/tickets", { method: "POST", body: { subject: subject.trim(), description: description.trim(), category, priority, agreementId: agreementId || undefined }, idempotencyKey: key.current }),
    { invalidate: ["/tickets"], success: "Ticket opened", onSuccess: ({ ticket }) => { onClose(); router.push(`/support/${ticket.id}`); }, silent: true },
  );
  const f = fieldErrors(create.error);
  const ready = subject.trim().length >= 5 && description.trim().length >= 10;

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title="New support ticket"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={create.isPending} disabled={!ready} onClick={() => create.mutate(undefined)}>Open ticket</Button></>}
    >
      <div className="space-y-4">
        <TextField label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} error={f.subject} hint="At least 5 characters" />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Category" value={category} onChange={(e) => setCategory(e.target.value)} options={options("ticketCategories")} error={f.category} />
          <SelectField label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)} options={options("ticketPriorities").filter((p) => p.value !== "URGENT")} />
        </div>
        {agreementId && <p className="rounded-lg bg-wash px-3 py-2 text-xs text-muted">Linked to an agreement. <button type="button" className="cursor-pointer underline" onClick={() => setAgreementId("")}>Remove</button></p>}
        <TextAreaField label="What's happening?" rows={6} value={description} onChange={(e) => setDescription(e.target.value)} error={f.description} hint="At least 10 characters. Include what you expected and what happened." />
        {create.error && !Object.keys(f).length && <ErrorBox error={create.error} />}
      </div>
    </Modal>
  );
}
