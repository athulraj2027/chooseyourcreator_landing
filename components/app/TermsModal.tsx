"use client";

import { useState } from "react";
import { Button, Modal, SelectField, TextAreaField, TextField } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { useMeta } from "@/lib/meta";
import { useAction } from "@/lib/query";
import { useDirty } from "@/lib/useDirty";
import type { AgreementDetail } from "@/lib/types";

/** A brand edits the terms of an agreement nobody is bound by yet. */
export function TermsModal({ a, onClose }: { a: AgreementDetail; onClose: () => void }) {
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
    { invalidate: ["/agreements", "/chat"], success: "Terms updated — both sides will need to sign again", onSuccess: onClose, message: (e) => (e instanceof ApiError && e.status === 409 ? "The agreement changed while you were editing. Close this and reopen it." : undefined) },
  );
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
    </Modal>
  );
}
