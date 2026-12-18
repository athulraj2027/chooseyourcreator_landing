"use client";

import Link from "next/link";
import { useState } from "react";
import { Landmark, Plus, Wallet } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { DataView, ViewBar, useViewMode } from "@/components/app/dataview";
import { Badge, Button, Card, ConfirmModal, Empty, ErrorBox, Modal, PageHeader, Pagination, QueryState, SectionTitle, SelectField, Stat, StatusBadge, Switch, TextField } from "@/components/ui";
import { api, fieldErrors, newIdempotencyKey } from "@/lib/api";
import { formatDate, formatPaise } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { BankAccount, Paged, Payout } from "@/lib/types";

export default function EarningsPage() {
  return (
    <RoleGate role="CREATOR">
      <PageHeader title="Earnings" subtitle="Payouts from your completed work, sent to your bank account." />
      <Payouts />
      <Banks />
    </RoleGate>
  );
}

function Payouts() {
  const [view, setView] = useViewMode("payouts", "table");
  const [page, setPage] = useState(1);
  const [claiming, setClaiming] = useState<Payout | null>(null);
  const [mode, setMode] = useState("IMPS");
  const query = useApi<Paged<Payout>>("/finance/payouts/mine", { page, limit: 10 }, { keep: true });
  const claim = useAction((id: string) => api(`/finance/payouts/${id}/claim`, { method: "POST", body: { transferMode: mode } }), { invalidate: ["/finance"], success: "Payout on its way", onSuccess: () => setClaiming(null) });

  return (
    <section className="mb-10">
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No payouts yet" text="When a brand approves your work, your payout appears here." icon={<Wallet className="size-5" />} />}>
        {(d) => {
          const sum = (f: (p: Payout) => boolean) => d.items.filter(f).reduce((n, p) => n + p.netAmountPaise, 0);
          return (
            <>
              <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3">
                <Stat label="Paid out (this page)" value={formatPaise(sum((p) => p.status === "SUCCESS"))} />
                <Stat label="In progress" value={formatPaise(sum((p) => ["QUEUED", "PROCESSING"].includes(p.status)))} />
                <Stat label="Needs your action" value={formatPaise(sum((p) => ["AWAITING_BANK_ACCOUNT", "FAILED"].includes(p.status)))} />
              </div>
              <ViewBar mode={view} onMode={setView}>{d.pagination.total} payout{d.pagination.total === 1 ? "" : "s"}</ViewBar>
              <DataView
                items={d.items}
                mode={view}
                getKey={(p) => p.id}
                renderCard={(p) => (
                  <div className="card flex flex-col gap-3 p-5 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-base font-medium">{formatPaise(p.netAmountPaise, p.currency)}</p>
                      <StatusBadge status={p.status} />
                    </div>
                    {p.kind === "REFERRAL_REWARD" && <div><Badge tone="blue">Referral reward</Badge></div>}
                    <p className="text-xs text-muted">{formatDate(p.settledAt ?? p.createdAt)}{p.utr ? ` · UTR ${p.utr}` : ""} · <Link href={`/agreements/${p.agreementId}`} className="underline">Agreement</Link></p>
                    {p.failureReason && <p className="text-xs text-accent">{p.failureReason}</p>}
                    {["AWAITING_BANK_ACCOUNT", "FAILED"].includes(p.status) && <div className="mt-auto"><Button size="sm" onClick={() => setClaiming(p)}>Claim</Button></div>}
                  </div>
                )}
                columns={[
                  { key: "amount", header: "Amount", cell: (p) => <span className="whitespace-nowrap font-medium">{formatPaise(p.netAmountPaise, p.currency)} {p.kind === "REFERRAL_REWARD" && <Badge tone="blue">Referral</Badge>}</span> },
                  { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
                  { key: "date", header: "Date", cell: (p) => <span className="whitespace-nowrap text-muted">{formatDate(p.settledAt ?? p.createdAt)}</span> },
                  { key: "utr", header: "UTR", cell: (p) => <span className="text-muted">{p.utr ?? "–"}</span> },
                  { key: "agreement", header: "Agreement", cell: (p) => <Link href={`/agreements/${p.agreementId}`} className="underline">View</Link> },
                  { key: "act", header: "", align: "right", cell: (p) => (["AWAITING_BANK_ACCOUNT", "FAILED"].includes(p.status) ? <Button size="sm" onClick={() => setClaiming(p)}>Claim</Button> : p.failureReason ? <span className="text-xs text-accent">{p.failureReason}</span> : null) },
                ]}
              />
              <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
            </>
          );
        }}
      </QueryState>
      <Modal open={!!claiming} onClose={() => setClaiming(null)} title="Claim payout" tone="money" footer={<><Button variant="ghost" onClick={() => setClaiming(null)}>Cancel</Button><Button loading={claim.isPending} onClick={() => claiming && claim.mutate(claiming.id)}>Send {claiming ? formatPaise(claiming.netAmountPaise) : ""}</Button></>}>
        <div className="space-y-3 text-sm">
          <p className="text-muted">We'll send it to your primary verified bank account. Add one below first if you haven't.</p>
          <SelectField label="Transfer method" value={mode} onChange={(e) => setMode(e.target.value)} options={["IMPS", "NEFT", "UPI"].map((v) => ({ value: v, label: v }))} />
        </div>
      </Modal>
    </section>
  );
}

function Banks() {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<BankAccount | null>(null);
  const query = useApi<{ accounts: BankAccount[] }>("/finance/bank-accounts/mine");
  const opts = { invalidate: ["/finance"] };
  const primary = useAction((id: string) => api(`/finance/bank-accounts/${id}/primary`, { method: "PATCH" }), { ...opts, success: "Primary account updated" });
  const remove = useAction((id: string) => api(`/finance/bank-accounts/${id}`, { method: "DELETE" }), { ...opts, success: "Account removed", onSuccess: () => setRemoving(null) });

  return (
    <section>
      <SectionTitle actions={<Button size="sm" variant="ghost" onClick={() => setAdding(true)}><Plus className="size-3.5" /> Add account</Button>}>Bank accounts</SectionTitle>
      <QueryState query={query} isEmpty={(d) => d.accounts.length === 0} empty={<Empty title="No bank account" text="Add one so we can pay you." icon={<Landmark className="size-5" />} action={<Button onClick={() => setAdding(true)}>Add bank account</Button>} />}>
        {({ accounts }) => (
          <div className="grid gap-3 sm:grid-cols-2">
            {accounts.map((a) => (
              <Card key={a.id} className="space-y-2 !p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{a.bankName ?? "Bank account"} ••{a.accountNumberLast4}</p>
                    <p className="text-xs text-muted">{a.accountHolderName} · {a.ifscCode}{a.upiId ? ` · ${a.upiId}` : ""}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1"><StatusBadge status={a.verificationStatus} />{a.isPrimary && <Badge tone="blue">Primary</Badge>}</div>
                </div>
                <div className="flex gap-2">
                  {!a.isPrimary && a.verificationStatus === "VERIFIED" && <Button size="sm" variant="ghost" loading={primary.isPending} onClick={() => primary.mutate(a.id)}>Make primary</Button>}
                  <Button size="sm" variant="subtle" onClick={() => setRemoving(a)}>Remove</Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </QueryState>
      {adding && <AddBank onClose={() => setAdding(false)} />}
      <ConfirmModal open={!!removing} onClose={() => setRemoving(null)} tone="money" danger title="Remove bank account?" text="Accounts with payouts in progress can't be removed." confirmLabel="Remove" loading={remove.isPending} onConfirm={() => removing && remove.mutate(removing.id)} />
    </section>
  );
}

function AddBank({ onClose }: { onClose: () => void }) {
  const [holder, setHolder] = useState("");
  const [number, setNumber] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [upi, setUpi] = useState("");
  const [primary, setPrimary] = useState(true);
  const add = useAction(
    () => api("/finance/bank-accounts", { method: "POST", body: { accountHolderName: holder.trim(), accountNumber: number.trim(), ifscCode: ifsc.trim().toUpperCase(), upiId: upi.trim() || undefined, setAsPrimary: primary }, idempotencyKey: newIdempotencyKey() }),
    { invalidate: ["/finance"], success: "Bank account verified and added", onSuccess: onClose, silent: true },
  );
  const f = fieldErrors(add.error);
  return (
    <Modal open onClose={onClose} title="Add bank account" tone="money" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={add.isPending} disabled={!holder.trim() || !number.trim() || !ifsc.trim()} onClick={() => add.mutate(undefined)}>Verify and add</Button></>}>
      <div className="space-y-4">
        <p className="text-xs text-muted">The name must match what the bank has on file. We verify it before saving.</p>
        <TextField label="Account holder name" value={holder} onChange={(e) => setHolder(e.target.value)} error={f.accountHolderName} />
        <TextField label="Account number" inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value)} error={f.accountNumber} />
        <TextField label="IFSC" value={ifsc} onChange={(e) => setIfsc(e.target.value)} error={f.ifscCode} placeholder="HDFC0001234" />
        <TextField label="UPI ID (optional)" value={upi} onChange={(e) => setUpi(e.target.value)} error={f.upiId} />
        <Switch label="Use as my primary account" checked={primary} onChange={setPrimary} />
        {add.error && !Object.keys(f).length && <ErrorBox error={add.error} />}
        <p className="text-[11px] text-muted">Your account number is stored encrypted.</p>
      </div>
    </Modal>
  );
}
