"use client";

import { useParams } from "next/navigation";
import { Printer } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { Button, Card, ConfirmButton, DefinitionList, PageHeader, QueryState, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { openCheckout, paymentReturnUrl, type GatewayCheckout } from "@/lib/checkout";
import { formatDate, formatDateTime, formatPaise, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Invoice } from "@/lib/types";

export default function PlanInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const query = useApi<{ invoice: Invoice }>(`/subscriptions/me/invoices/${id}`);
  return (
    <RoleGate role="BRAND">
      <QueryState query={query}>{({ invoice }) => <Detail i={invoice} />}</QueryState>
    </RoleGate>
  );
}

function Detail({ i }: { i: Invoice }) {
  const verify = useAction(() => api(`/subscriptions/orders/${i.orderId}/verify`, { method: "POST" }), { invalidate: ["/subscriptions", "/plans"], success: "Payment status updated" });
  const pay = useAction(async () => {
    const r = await api<{ checkout: GatewayCheckout }>(`/subscriptions/bills/${i.id}/pay`, { method: "POST", body: { returnUrl: paymentReturnUrl("plan") } });
    await openCheckout(r.checkout);
  });
  const money = (paise: number) => formatPaise(paise, i.currency);
  const lines: [string, string][] = [
    ["Amount", money(i.baseAmountPaise)],
    ...(i.prorationCreditPaise ? ([["Credit for unused time", `−${money(i.prorationCreditPaise)}`]] as [string, string][]) : []),
    ["GST", money(i.gstAmountPaise)],
  ];
  return (
    <div className="w-full">
      <PageHeader title="Plan invoice" subtitle={i.billTitle ?? i.targetPlan?.name} actions={<Button variant="ghost" className="print:hidden" onClick={() => window.print()}><Printer className="size-4" /> Print or save</Button>} />
      <Card className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <p className="h-display text-3xl">{money(i.totalAmountPaise)}</p>
          <StatusBadge status={i.status} />
        </div>
        <dl className="space-y-2 rounded-lg bg-wash p-3 text-sm">
          {lines.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}
          <div className="flex justify-between gap-3 border-t border-line pt-2 font-medium"><dt>Total</dt><dd>{money(i.totalAmountPaise)}</dd></div>
        </dl>
        <DefinitionList
          items={[
            ["Invoice number", i.invoiceNumber],
            ["Billing", humanize(i.billingInterval)],
            ["Period", i.periodStart && i.periodEnd ? `${formatDate(i.periodStart)} to ${formatDate(i.periodEnd)}` : null],
            ["Issued", formatDateTime(i.createdAt)],
            ["Paid", i.paidAt && formatDateTime(i.paidAt)],
            ["Method", i.paymentMethod && humanize(i.paymentMethod.toUpperCase())],
            ["Payment reference", i.providerPaymentId],
            ["Order number", i.orderId],
          ]}
        />
      </Card>
      {i.status === "OPEN" && (i.isCustomBill || i.provider) && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row print:hidden">
          {i.isCustomBill && <ConfirmButton loading={pay.isPending} onConfirm={() => pay.mutate(undefined)} confirm={{ title: "Pay this invoice?", text: `${money(i.totalAmountPaise)} will be charged to you.`, confirmLabel: "Pay", tone: "money" }}>Pay {money(i.totalAmountPaise)}</ConfirmButton>}
          {i.provider && <Button variant="ghost" loading={verify.isPending} onClick={() => verify.mutate(undefined)}>Check payment</Button>}
        </div>
      )}
    </div>
  );
}
