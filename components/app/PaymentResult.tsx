"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { CircleCheck, CircleX, Clock } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { Button, Card, Empty, ErrorBox, LinkButton, Loading } from "@/components/ui";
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
      <div className="mx-auto max-w-md">
        <Result page={page} />
      </div>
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
  const view = {
    success: { icon: <CircleCheck className="size-8" />, tone: "bg-green-500/12 text-green-700 dark:text-green-400", title: "Payment successful", text: kind === "plan" ? `We received ${amount}. Your plan is updated.` : `We received ${amount}. It's held in escrow and released to the creator as work is approved.` },
    failed: { icon: <CircleX className="size-8" />, tone: "bg-accent/10 text-accent", title: "Payment failed", text: `Your payment of ${amount} didn't go through. If money left your account, your bank returns it automatically.` },
    return: { icon: <Clock className="size-8" />, tone: "bg-amber-500/15 text-amber-700 dark:text-amber-400", title: "Payment not confirmed yet", text: `We haven't received ${amount} yet. If you paid, check again in a minute before paying a second time.` },
  }[page];

  return (
    <Card className="space-y-5 text-center">
      <div className={`mx-auto grid size-16 place-items-center rounded-full ${view.tone}`}>{view.icon}</div>
      <div>
        <h1 className="h-display text-2xl">{view.title}</h1>
        <p className="mt-2 text-sm text-muted">{view.text}</p>
        <p className="mt-2 break-all text-xs text-muted">Order {orderId}</p>
      </div>
      <div className="flex flex-col gap-2 [&>*]:min-h-11 [&>*]:justify-center">
        {page === "success" && <LinkButton href={d.receiptHref} variant="primary">View receipt</LinkButton>}
        {page === "failed" && <LinkButton href={d.retryHref} variant="primary">Try again</LinkButton>}
        {page === "return" && <Button loading={query.isFetching} onClick={() => void query.refetch()}>Check again</Button>}
        <LinkButton href={page === "success" ? d.retryHref : "/invoices"}>{page !== "success" ? "Go to invoices" : kind === "plan" ? "Back to plan & billing" : "Back to the agreement"}</LinkButton>
      </div>
    </Card>
  );
}
