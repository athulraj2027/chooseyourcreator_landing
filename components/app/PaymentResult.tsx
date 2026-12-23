"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, Check, Clock, X } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { Button, Empty, ErrorBox, LinkButton, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { formatPaise } from "@/lib/format";
import { useInvalidate } from "@/lib/query";
import type { Invoice, PaymentOrder } from "@/lib/types";

type Outcome = "success" | "failed" | "return";
type Kind = "agreement" | "plan";

type Checked = { outcome: Outcome; amountPaise: number; currency: string; receiptHref: string; retryHref: string };

const PAID = ["PAID", "REFUNDED", "PARTIALLY_REFUNDED"];
const DEAD = ["FAILED", "EXPIRED", "CANCELLED", "VOID"];

const outcomeOf = (status: string, attemptFailed?: boolean): Outcome => (PAID.includes(status) ? "success" : DEAD.includes(status) || attemptFailed ? "failed" : "return");

/** Asks the API (which asks the gateway) what happened. The address bar is never trusted for that. */
async function check(kind: Kind, orderId: string): Promise<Checked> {
  if (kind === "plan") {
    const r = await api<{ invoice: Invoice; attemptFailed?: boolean }>(`/subscriptions/orders/${orderId}/verify`, { method: "POST" });
    const i = r.invoice;
    return { outcome: outcomeOf(i.status, r.attemptFailed), amountPaise: i.totalAmountPaise, currency: i.currency, receiptHref: `/invoices/plan/${i.id}`, retryHref: "/billing" };
  }
  const r = await api<{ order: PaymentOrder; attemptFailed?: boolean }>(`/finance/orders/${orderId}/verify`, { method: "POST" });
  const o = r.order;
  return { outcome: outcomeOf(o.status, r.attemptFailed), amountPaise: o.amountPaise, currency: o.currency, receiptHref: `/invoices/payment/${o.orderId}`, retryHref: `/agreements/${o.agreementId}` };
}

/**
 * The page a payer lands on after the gateway. `/payments/return` checks the payment and moves on to
 * `/payments/success` or `/payments/failed`; a payment still being confirmed stays on `return`.
 */
export function PaymentResult({ page }: { page: Outcome }) {
  return (
    <RoleGate role="BRAND">
      <Result page={page} />
    </RoleGate>
  );
}

function Result({ page }: { page: Outcome }) {
  const router = useRouter();
  const invalidate = useInvalidate();
  const params = useSearchParams();
  const orderId = params.get("order_id") ?? "";
  const kind: Kind = params.get("kind") === "plan" ? "plan" : "agreement";
  const query = useQuery({
    queryKey: ["payment-check", kind, orderId],
    queryFn: async () => {
      const result = await check(kind, orderId);
      if (result.outcome === "success") invalidate("/agreements", "/finance", "/subscriptions", "/plans", "/analytics");
      return result;
    },
    enabled: !!orderId,
    staleTime: 0,
  });
  const outcome = query.data?.outcome;

  useEffect(() => {
    if (outcome && outcome !== page) router.replace(`/payments/${outcome}?${params.toString()}`);
  }, [outcome, page, params, router]);

  if (!orderId) return <Empty title="No payment to show" text="Your payments are listed under Invoices." action={<LinkButton href="/invoices">Go to invoices</LinkButton>} />;
  if (query.error) return <ErrorBox error={query.error} onRetry={() => void query.refetch()} />;
  const d = query.data;
  if (!d || d.outcome !== page) return <Loading label="Checking your payment…" />;

  const amount = formatPaise(d.amountPaise, d.currency);
  // Only a path inside this app: the address bar could say anything.
  const from = params.get("from");
  const backHref = from && /^\/(?![\/\\])/.test(from) ? from : d.retryHref;
  const view = {
    success: { icon: <Check className="size-10" strokeWidth={3} />, band: "from-green-600 to-emerald-500", iconTone: "text-green-600", panel: "border-green-500/30 bg-green-500/10", title: "Payment successful", text: kind === "plan" ? "Your plan is updated." : "The money is held in escrow and released to the creator as work is approved." },
    failed: { icon: <X className="size-10" strokeWidth={3} />, band: "from-red-600 to-rose-500", iconTone: "text-red-600", panel: "border-accent/30 bg-accent/10", title: "Payment failed", text: "The payment didn't go through. If money left your account, your bank returns it automatically." },
    return: { icon: <Clock className="size-10" strokeWidth={2.5} />, band: "from-amber-600 to-orange-500", iconTone: "text-amber-600", panel: "border-amber-500/40 bg-amber-500/10", title: "Payment not confirmed yet", text: "If you paid, check again in a minute before paying a second time." },
  }[page];

  return (
    <div className="card w-full overflow-hidden !p-0 text-center">
      <div className={`bg-gradient-to-br ${view.band} px-5 py-10 text-white sm:py-14`}>
        <div className={`pop mx-auto grid size-20 place-items-center rounded-full bg-white shadow-lg ring-8 ring-white/25 ${view.iconTone}`}>{view.icon}</div>
        <h1 className="h-display mt-6 text-2xl sm:text-3xl">{view.title}</h1>
        <p className="h-display mt-2 text-4xl sm:text-5xl">{amount}</p>
      </div>
      <div className="mx-auto max-w-xl space-y-5 px-4 py-6 sm:py-8">
        <p className={`rounded-xl border p-4 text-sm ${view.panel}`}>{view.text}</p>
        <p className="break-all text-xs text-muted">Order {orderId}</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center [&>*]:min-h-11 [&>*]:justify-center">
          {page === "success" && <LinkButton href={d.receiptHref} variant="primary">View receipt</LinkButton>}
          {page === "failed" && <LinkButton href={d.retryHref} variant="primary">Try again</LinkButton>}
          {page === "return" && <Button loading={query.isFetching} onClick={() => void query.refetch()}>Check again</Button>}
          <LinkButton href={backHref}><ArrowLeft className="size-4" /> Go back</LinkButton>
          <LinkButton href="/invoices">Invoices</LinkButton>
        </div>
      </div>
    </div>
  );
}
