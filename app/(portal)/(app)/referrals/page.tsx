"use client";

import { useState } from "react";
import { Copy } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { Badge, Button, Card, DefinitionList, ErrorBox, PageHeader, QueryState, SectionTitle, Stat, StatusBadge, TextField } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, formatPaise, humanize } from "@/lib/format";
import { useToast } from "@/components/Toast";
import { useAction, useApi } from "@/lib/query";

type Affiliate = {
  referralCode: string;
  referralCodeDisabled: boolean;
  referralShareBps: number;
  referrals: { total: number; rewarded: number; earnedPaise: number; items: { referredName: string; status: string; rewardPaise: number | null; joinedAt: string }[] };
  promo: { url: string; status: string; submittedAt?: string } | null;
  commissionWaiver: string;
  promoHoldDays: number;
};

export default function ReferralsPage() {
  const toast = useToast();
  const [url, setUrl] = useState("");
  const query = useApi<Affiliate>("/affiliate/me");
  const submit = useAction(() => api("/affiliate/promos", { method: "POST", body: { url: url.trim() } }), { invalidate: ["/affiliate"], success: "Submitted for review", onSuccess: () => setUrl("") });

  return (
    <RoleGate role="CREATOR">
      <PageHeader title="Refer & earn" subtitle="Bring creators to the platform, or promote it, and keep more of what you earn." />
      <QueryState query={query}>
        {(a) => (
          <div className="space-y-6">
            <Card className="space-y-3">
              <SectionTitle>Your referral code</SectionTitle>
              <div className="flex flex-wrap items-center gap-3">
                <code className="rounded-lg bg-wash px-4 py-2 text-lg font-semibold tracking-widest ring-1 ring-line">{a.referralCode}</code>
                <Button variant="ghost" size="sm" onClick={() => void navigator.clipboard.writeText(a.referralCode).then(() => toast.success("Copied"))}><Copy className="size-3.5" /> Copy</Button>
                {a.referralCodeDisabled && <Badge tone="red">Disabled</Badge>}
              </div>
              <p className="text-sm text-muted">New creators enter it when they sign up. When they finish their first campaign that pays commission, you get {a.referralShareBps / 100}% of that commission.</p>
            </Card>
            <div className="grid grid-cols-3 gap-3">
              <Stat label="Referred" value={a.referrals.total} />
              <Stat label="Rewarded" value={a.referrals.rewarded} />
              <Stat label="Earned" value={formatPaise(a.referrals.earnedPaise)} />
            </div>
            {a.referrals.items.length > 0 && (
              <div className="card divide-y divide-line overflow-hidden !p-0">
                {a.referrals.items.map((r, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 px-4 py-3 text-sm"><span>{r.referredName} <span className="text-xs text-muted">joined {formatDate(r.joinedAt)}</span></span><span className="flex items-center gap-3">{r.rewardPaise ? formatPaise(r.rewardPaise) : ""}<StatusBadge status={r.status} /></span></div>
                ))}
              </div>
            )}
            <Card className="space-y-3">
              <SectionTitle>Commission-free campaign</SectionTitle>
              <p className="text-sm text-muted">Post about ChooseYourCreator on a connected account (with a paid-promotion disclosure) and keep it up for {a.promoHoldDays} days. Your next paid campaign then has no platform commission.</p>
              <DefinitionList items={[["Status", <StatusBadge key="s" status={a.commissionWaiver === "NONE" ? "PENDING" : a.commissionWaiver} />], ["Your post", a.promo ? <span key="p" className="flex items-center gap-2 break-all">{a.promo.url} <StatusBadge status={a.promo.status} /></span> : "Not submitted"]]} />
              {(!a.promo || ["REJECTED", "REMOVED"].includes(a.promo.status)) && a.commissionWaiver === "NONE" && (
                <div className="flex flex-wrap items-end gap-2">
                  <TextField className="min-w-60 flex-1" label="Link to your post" type="url" value={url} onChange={(e) => setUrl(e.target.value)} />
                  <Button loading={submit.isPending} disabled={!url.trim()} onClick={() => submit.mutate(undefined)}>Submit</Button>
                </div>
              )}
              {submit.error && <ErrorBox error={submit.error} />}
              <p className="text-xs text-muted">Status: {humanize(a.commissionWaiver)}</p>
            </Card>
          </div>
        )}
      </QueryState>
    </RoleGate>
  );
}
