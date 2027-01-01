"use client";

import { useId, useState, type ReactNode } from "react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { AreaChart, ChartCard, ChartEmpty, Delta } from "@/components/app/charts";
import { daysUntil, formatDate, formatMoney, humanize, statusTone } from "@/lib/format";
import type { Agreement, AgreementStatus } from "@/lib/types";

/** Pieces both dashboards share, so the creator and the brand side keep one layout. */

/** State colours for bars that count by status. The label beside each bar always names the state. */
export const STATE = { live: "var(--chart-1)", good: "var(--good)", waiting: "var(--chart-3)", stopped: "var(--accent)", idle: "var(--muted)" } as const;

export function agreementColor(status: string) {
  if (status === "ACTIVE") return STATE.live;
  if (status === "COMPLETED") return STATE.good;
  if (status.startsWith("PENDING")) return STATE.waiting;
  if (status === "DRAFT") return STATE.idle;
  return STATE.stopped;
}

/** A platform keeps its colour in every chart. */
export const PLATFORM_COLOR: Record<string, string> = { YOUTUBE: "var(--chart-4)", INSTAGRAM: "var(--chart-1)", FACEBOOK: "var(--chart-5)" };

const BADGE: Record<ReturnType<typeof statusTone>, BadgeVariant> = { green: "green", amber: "yellow", red: "red", blue: "purple", gray: "neutral" };

/** The number the page is about, with its trend. */
export function LeadCard({ label, value, change, note, name, labels, values, format, empty, className }: { label: string; value: string; change: number | null; note: string; name: string; labels: string[]; values: number[]; format: (n: number) => string; empty: string; className?: string }) {
  return (
    <Card padding={5} className={`min-w-0 ${className ?? ""}`}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Text type="label" color="secondary">{label}</Text>
          <HStack gap={3} align="center" wrap="wrap">
            <Heading level={2} type="display-1" className="tabular-nums">{value}</Heading>
            <Delta value={change} />
          </HStack>
          <Text type="supporting" color="secondary">{note}</Text>
        </VStack>
        {values.some((v) => v > 0) ? <AreaChart name={name} labels={labels} values={values} format={format} height={300} /> : <ChartEmpty text={empty} />}
      </VStack>
    </Card>
  );
}

function dueBadge(left: number | null) {
  if (left === null) return null;
  if (left < 0) return <Badge variant="error" label={`${-left}d overdue`} />;
  return <Badge variant={left <= 3 ? "yellow" : "neutral"} label={left === 0 ? "Due today" : `${left}d left`} />;
}

/** Active agreements, soonest deadline first, with how much is delivered. */
export function Deadlines({ agreements, as, className }: { agreements: Agreement[]; as: "CREATOR" | "BRAND"; className?: string }) {
  return (
    <ChartCard title="Deadlines" subtitle="Your active agreements, soonest first" {...(className ? { className } : {})}>
      {agreements.length ? (
        <List hasDividers edge="outset">
          {agreements.map((a) => (
            <ListItem
              key={a.id}
              href={`/agreements/${a.id}`}
              align="start"
              label={a.campaignTitle}
              description={
                <VStack gap={2}>
                  <Text type="supporting" color="secondary">{as === "BRAND" ? a.creator.displayName : a.brand.companyName}, ends {formatDate(a.endDate)}</Text>
                  <ProgressBar label="Deliverables approved" value={a.deliverablesApproved} max={a.deliverablesTotal || 1} hasValueLabel formatValueLabel={() => `${a.deliverablesApproved} of ${a.deliverablesTotal}`} />
                </VStack>
              }
              endContent={dueBadge(daysUntil(a.endDate))}
            />
          ))}
        </List>
      ) : (
        <ChartEmpty text="No active agreements." />
      )}
    </ChartCard>
  );
}

/** Recent agreements as one list. */
export function AgreementList({ agreements, as }: { agreements: Agreement[]; as: "CREATOR" | "BRAND" }) {
  return (
    <Card padding={2}>
      <List hasDividers>
        {agreements.map((a) => {
          const other = as === "BRAND" ? a.creator.displayName : a.brand.companyName;
          const image = as === "BRAND" ? a.creator.avatarUrl : a.brand.logoUrl;
          return (
            <ListItem
              key={a.id}
              href={`/agreements/${a.id}`}
              startContent={<Avatar name={other} size={40} {...(image ? { src: image } : {})} />}
              label={a.campaignTitle}
              description={`${other}, due ${formatDate(a.endDate)}`}
              endContent={
                <VStack gap={1} align="end">
                  <Text type="label" hasTabularNumbers>{a.compensationType === "BARTER" ? "Barter" : formatMoney(a.agreedAmount, a.currency)}</Text>
                  <Badge variant={BADGE[statusTone(a.status satisfies AgreementStatus)]} label={humanize(a.status)} />
                </VStack>
              }
            />
          );
        })}
      </List>
    </Card>
  );
}

/** Splits the detail charts into views, so a phone shows one subject at a time. */
export function DashboardTabs({ tabs }: { tabs: { id: string; label: string; content: ReactNode }[] }) {
  const [view, setView] = useState(tabs[0]!.id);
  const base = useId();
  const current = tabs.find((t) => t.id === view) ?? tabs[0]!;
  return (
    <VStack gap={4}>
      <TabList role="tablist" aria-label="Dashboard details" value={current.id} onChange={setView} size="lg" hasDivider>
        {tabs.map((t) => <Tab key={t.id} id={`${base}-${t.id}`} value={t.id} label={t.label} panelId={`${base}-panel`} className="min-h-11" />)}
      </TabList>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${current.id}`} className="space-y-4">{current.content}</div>
    </VStack>
  );
}
