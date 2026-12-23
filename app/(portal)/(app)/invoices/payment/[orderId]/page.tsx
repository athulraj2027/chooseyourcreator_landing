"use client";

import { useParams } from "next/navigation";
import { Printer } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { Button, Card, DefinitionList, LinkButton, PageHeader, QueryState, StatusBadge } from "@/components/ui";
import { formatDateTime, formatPaise, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { PaymentReceipt } from "@/lib/types";

export default function PaymentReceiptPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const query = useApi<{ receipt: PaymentReceipt }>(`/finance/orders/${orderId}`);
  return (
    <RoleGate role="BRAND">
      <QueryState query={query}>{({ receipt }) => <Receipt r={receipt} />}</QueryState>
    </RoleGate>
  );
}

function Receipt({ r }: { r: PaymentReceipt }) {
  const o = r.order;
  const paid = !!o.paidAt;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={paid ? "Payment receipt" : "Payment request"} subtitle={r.campaignTitle} actions={<Button variant="ghost" className="print:hidden" onClick={() => window.print()}><Printer className="size-4" /> Print or save</Button>} />
      <Card className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <p className="h-display text-3xl">{formatPaise(o.amountPaise, o.currency)}</p>
          <StatusBadge status={o.status} />
        </div>
        <DefinitionList
          items={[
            ["Paid by", r.brandName],
            ["For work by", r.creatorName],
            ["Agreement", r.agreementNumber],
            ["Order number", o.orderId],
            ["Payment reference", o.providerPaymentId],
            ["Method", o.paymentMethod && humanize(o.paymentMethod.toUpperCase())],
            ["Created", formatDateTime(o.createdAt)],
            ["Paid", o.paidAt && formatDateTime(o.paidAt)],
            ...(r.refundedAmountPaise > 0 ? ([["Refunded", formatPaise(r.refundedAmountPaise, o.currency)]] as [string, string][]) : []),
          ]}
        />
        <p className="text-xs text-muted">This confirms a payment into escrow. It is not a GST tax invoice.</p>
      </Card>
      <div className="mt-4 print:hidden">
        <LinkButton href={`/agreements/${o.agreementId}`} className="min-h-11 w-full justify-center sm:w-auto">Open the agreement</LinkButton>
      </div>
    </div>
  );
}
