"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { Badge, Button, Card, ConfirmModal, ErrorBox, LinkButton, Modal, PageHeader, QueryState, SectionTitle, SelectField, StatusBadge, TextAreaField, TextField } from "@/components/ui";
import { api, fieldErrors, newIdempotencyKey } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { openCheckout, paymentReturnUrl, type GatewayCheckout } from "@/lib/checkout";
import { formatDate, formatPaise, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Plan } from "@/lib/types";

type Sub = { subscription: { id: string; status: string; billingInterval: string; currentPeriodEnd: string | null; cancelAtPeriodEnd: boolean; trialEndsAt: string | null } | null; plan?: Plan | null; effectivePlan?: Plan | null };

const limit = (n: number) => (n < 0 ? "Unlimited" : String(n));

export default function BillingPage() {
  return (
    <RoleGate role="BRAND">
      <PageHeader title="Plan & billing" subtitle="Your plan decides how many campaigns you can run." />
      <Current />
      <Plans />
      <LinkButton href="/invoices" className="min-h-11 w-full justify-center sm:w-auto">See your invoices</LinkButton>
    </RoleGate>
  );
}

function Current() {
  const sub = useApi<Sub>("/subscriptions/me");
  const ent = useApi<{ entitlements: Plan & { planName: string; freeTrial: { allowance: number; remaining: number } | null } }>("/plans/me/entitlements");
  const [action, setAction] = useState<null | "cancel" | "pause">(null);
  const opts = { invalidate: ["/subscriptions", "/plans"] };
  const pause = useAction(() => api("/subscriptions/me/pause", { method: "POST", body: {} }), { ...opts, success: "Subscription paused", onSuccess: () => setAction(null) });
  const resume = useAction(() => api("/subscriptions/me/resume", { method: "POST" }), { ...opts, success: "Subscription resumed" });
  const cancel = useAction(() => api("/subscriptions/me/cancel", { method: "POST", body: { immediate: false } }), { ...opts, success: "Will cancel at the end of the period", onSuccess: () => setAction(null) });
  const s = sub.data?.subscription;
  const e = ent.data?.entitlements;

  return (
    <Card className="mb-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-muted">Current plan</p>
          <p className="h-display text-2xl">{e?.planName ?? "…"} {s && <StatusBadge status={s.status} />}</p>
          {s?.currentPeriodEnd && <p className="text-xs text-muted">{s.cancelAtPeriodEnd ? "Ends" : "Renews"} {formatDate(s.currentPeriodEnd)}</p>}
        </div>
        {s && (
          <div className="flex gap-2">
            {s.status === "PAUSED" || s.cancelAtPeriodEnd ? <Button variant="ghost" size="sm" className="min-h-10" loading={resume.isPending} onClick={() => resume.mutate(undefined)}>Resume</Button> : (
              <>
                <Button variant="ghost" size="sm" className="min-h-10" onClick={() => setAction("pause")}>Pause</Button>
                <Button variant="danger" size="sm" className="min-h-10" onClick={() => setAction("cancel")}>Cancel</Button>
              </>
            )}
          </div>
        )}
      </div>
      {e && (
        <dl className="grid grid-cols-2 gap-3 text-sm lg:grid-cols-4">
          {([e.freeTrial ? ["Free campaigns left", `${e.freeTrial.remaining} of ${e.freeTrial.allowance}`] : ["Active campaigns", limit(e.maxActiveCampaigns)], ["Creators per campaign", limit(e.maxCreatorsPerCampaign)], ["Monthly invites", limit(e.monthlyInviteLimit)], ["Private campaigns", e.allowPrivateCampaigns ? "Yes" : "No"]] as const).map(([k, v]) => (
            <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
        </dl>
      )}
      <ConfirmModal open={action === "pause"} onClose={() => setAction(null)} tone="money" title="Pause subscription?" text="You move to the Free plan straight away and aren't renewed while paused. Time you've already paid for isn't added back when you resume. Your campaigns stay." confirmLabel="Pause" loading={pause.isPending} onConfirm={() => pause.mutate(undefined)} />
      <ConfirmModal open={action === "cancel"} onClose={() => setAction(null)} tone="money" danger title="Cancel subscription?" text="You keep the plan until the end of the current period, then move to the free plan." confirmLabel="Cancel plan" loading={cancel.isPending} onConfirm={() => cancel.mutate(undefined)} />
    </Card>
  );
}

function Plans() {
  // Ask only for plans this account can buy: agency plans stay hidden from brands.
  const { brand } = useAuth();
  const plans = useApi<{ plans: Plan[] }>("/plans", { accountType: brand?.accountType });
  const ent = useApi<{ entitlements: { planCode: string } }>("/plans/me/entitlements");
  const [interval, setInterval] = useState<"MONTHLY" | "ANNUAL">("MONTHLY");
  const [choice, setChoice] = useState<Plan | null>(null);
  const [custom, setCustom] = useState(false);

  return (
    <section className="mb-10">
      <SectionTitle actions={<div className="flex rounded-lg border border-line p-0.5 text-xs">{(["MONTHLY", "ANNUAL"] as const).map((i) => <button key={i} type="button" onClick={() => setInterval(i)} className={`min-h-10 cursor-pointer rounded-md px-3 py-1 sm:min-h-0 ${interval === i ? "bg-ink text-on-ink" : "text-muted"}`}>{humanize(i)}</button>)}</div>}>Plans</SectionTitle>
      <QueryState query={plans}>
        {({ plans: list }) => (
          <div className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
            {list.map((p) => {
              const price = interval === "MONTHLY" ? p.monthlyPricePaise : p.annualPricePaise;
              const current = ent.data?.entitlements.planCode === p.code;
              return (
                <Card key={p.id} className="flex flex-col gap-3">
                  <div><p className="font-medium">{p.name}</p><p className="h-display text-2xl">{price === 0 ? "Free" : formatPaise(price, p.currency)}<span className="text-xs font-normal text-muted">{price ? `/${interval === "MONTHLY" ? "mo" : "yr"}` : ""}</span></p></div>
                  {p.description && <p className="text-xs text-muted">{p.description}</p>}
                  <ul className="space-y-1 text-xs">
                    {[p.freeCampaigns != null ? `${p.freeCampaigns} free campaigns in total` : `${limit(p.maxActiveCampaigns)} active campaigns`, `${limit(p.maxCreatorsPerCampaign)} creators per campaign`, `${limit(p.monthlyInviteLimit)} invites / month`, p.allowPrivateCampaigns ? "Private campaigns" : null].filter(Boolean).map((t) => <li key={t} className="flex gap-1.5"><Check className="mt-0.5 size-3 shrink-0 text-green-600" />{t}</li>)}
                  </ul>
                  <div className="mt-auto pt-2">{current ? <Badge tone="blue">Current plan</Badge> : p.isDefaultFree ? null : <Button className="min-h-11 w-full" size="sm" onClick={() => setChoice(p)}>{p.trialDays ? `Try ${p.trialDays} days free` : "Choose plan"}</Button>}</div>
                </Card>
              );
            })}
          </div>
        )}
      </QueryState>
      <p className="mt-4 text-sm text-muted">Need something bigger? <button type="button" className="min-h-10 cursor-pointer underline" onClick={() => setCustom(true)}>Ask for a custom plan</button>.</p>
      {choice && <Checkout plan={choice} interval={interval} onClose={() => setChoice(null)} />}
      {custom && <CustomRequest onClose={() => setCustom(false)} />}
    </section>
  );
}

type Preview = { totalAmountPaise?: number; gstAmountPaise?: number; prorationCreditPaise?: number; recommendedBillingMode?: string };

function Checkout({ plan, interval, onClose }: { plan: Plan; interval: string; onClose: () => void }) {
  const pv = useAction(() => api<Preview>("/subscriptions/upgrade-preview", { method: "POST", body: { planCode: plan.code, billingInterval: interval } }), { silent: true });
  const [trial, setTrial] = useState(false);
  const go = useAction(
    async () => {
      const r = await api<{ mode: string; checkout?: GatewayCheckout }>("/subscriptions/checkout", { method: "POST", body: { planCode: plan.code, billingInterval: interval, billingMode: "INVOICE_ORDER", useTrial: trial, returnUrl: paymentReturnUrl("plan") }, idempotencyKey: newIdempotencyKey() });
      if (r.checkout) await openCheckout(r.checkout);
      return r;
    },
    {
      invalidate: ["/subscriptions", "/plans"],
      onSuccess: (r) => {
        if (!r.checkout) onClose();
      },
    },
  );
  const p = pv.data;
  return (
    <Modal open onClose={onClose} tone="money" title={`Switch to ${plan.name}`} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={go.isPending} onClick={() => go.mutate(undefined)}>{trial ? "Start free trial" : "Continue to payment"}</Button></>}>
      <div className="space-y-4 text-sm">
        <p>{plan.name} · {humanize(interval)} · {formatPaise(interval === "MONTHLY" ? plan.monthlyPricePaise : plan.annualPricePaise, plan.currency)} + GST</p>
        {plan.trialDays > 0 && <label className="flex items-center gap-2"><input type="checkbox" checked={trial} onChange={(e) => setTrial(e.target.checked)} /> Start with a {plan.trialDays}-day free trial</label>}
        {!p ? <Button variant="ghost" size="sm" loading={pv.isPending} onClick={() => pv.mutate(undefined)}>Show exact total</Button> : (
          <div className="space-y-1 rounded-lg bg-wash p-3">
            {p.prorationCreditPaise ? <p className="flex justify-between"><span className="text-muted">Credit for unused time</span>−{formatPaise(p.prorationCreditPaise)}</p> : null}
            <p className="flex justify-between"><span className="text-muted">GST</span>{formatPaise(p.gstAmountPaise)}</p>
            <p className="flex justify-between font-medium"><span>Total today</span>{formatPaise(p.totalAmountPaise)}</p>
          </div>
        )}
        {pv.error && <ErrorBox error={pv.error} />}
        <p className="text-xs text-muted">You'll be taken to our payment partner to pay. Your plan changes when the payment is confirmed.</p>
      </div>
    </Modal>
  );
}

function CustomRequest({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [interval, setInterval] = useState("ANNUAL");
  const send = useAction(() => api("/plans/custom-requests", { method: "POST", body: { contactName: name.trim(), contactEmail: email.trim(), billingInterval: interval, notes: notes.trim() || undefined } }), { invalidate: ["/plans"], success: "Request sent — we'll be in touch", onSuccess: onClose });
  const f = fieldErrors(send.error);
  return (
    <Modal open onClose={onClose} tone="money" title="Request a custom plan" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={send.isPending} disabled={!name.trim() || !email.trim()} onClick={() => send.mutate(undefined)}>Send request</Button></>}>
      <div className="space-y-4">
        <TextField label="Your name" value={name} onChange={(e) => setName(e.target.value)} error={f.contactName} />
        <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={f.contactEmail} />
        <SelectField label="Billing" value={interval} onChange={(e) => setInterval(e.target.value)} options={[{ value: "MONTHLY", label: "Monthly" }, { value: "ANNUAL", label: "Annual" }]} />
        <TextAreaField label="What do you need?" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} error={f.notes} />
      </div>
    </Modal>
  );
}
