"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Chart, ChartAxis, ChartGrid, area, bar, line } from "@astryxdesign/charts";
import { compact } from "@/lib/format";

const shortRupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact", maximumFractionDigits: 1 });

/**
 * Dashboard pieces, all built from Astryx components (@astryxdesign/core and /charts). This file only adapts our data
 * to them, so every page that shows numbers looks the same.
 */

/** Series colours, defined in globals.css so they follow the scheme (creator, brand) and the light and dark themes. */
export const CHART = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)"] as const;
export const chartColor = (i: number) => CHART[i % CHART.length]!;

// ---- frames ------------------------------------------------------------------------------------

export function ChartCard({ title, subtitle, actions, className, children }: { title: string; subtitle?: string | undefined; actions?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <Card padding={4} className={className ? `min-w-0 ${className}` : "min-w-0"}>
      <VStack gap={4}>
        <HStack gap={2} justify="between" align="start">
          <VStack gap={0.5} className="min-w-0">
            <Heading level={4} accessibilityLevel={3}>{title}</Heading>
            {subtitle && <Text type="supporting" color="secondary" as="p">{subtitle}</Text>}
          </VStack>
          {actions}
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}

export function ChartEmpty({ text = "No data for these filters yet." }: { text?: string }) {
  return <EmptyState isCompact title="Nothing to show yet" description={text} headingLevel={4} className="min-h-32" />;
}

/** Up / down change against the previous period. */
export function Delta({ value }: { value: number | null }) {
  if (value === null) return null;
  const up = value >= 0;
  return <Badge variant={up ? "green" : "red"} icon={up ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />} label={`${Math.abs(value)}%`} aria-label={`${up ? "Up" : "Down"} ${Math.abs(value)}% on the previous period`} />;
}

// ---- charts over time --------------------------------------------------------------------------

export type Series = { name: string; values: number[]; color: string };

/**
 * Astryx charts show their tooltip while a pointer moves over them, so a plain tap shows nothing. This turns a tap into
 * that movement, and keeps the tooltip open after the finger lifts, until the next tap somewhere else.
 */
function useTapTooltip() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let shownOn: Element | null = null;
    const send = (type: "pointermove" | "pointerout", to: Element, at?: PointerEvent) =>
      to.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: at ? "touch" : "mouse", clientX: at?.clientX ?? 0, clientY: at?.clientY ?? 0 }));
    const down = (e: PointerEvent) => {
      const target = e.target as Element;
      if (e.pointerType === "touch" && box.contains(target)) {
        shownOn = target;
        send("pointermove", target, e);
      } else if (shownOn) {
        send("pointerout", shownOn);
        shownOn = null;
      }
    };
    // Lifting the finger counts as leaving the chart, which would close the tooltip at once.
    const out = (e: PointerEvent) => e.pointerType === "touch" && e.stopPropagation();
    document.addEventListener("pointerdown", down);
    box.addEventListener("pointerout", out);
    return () => {
      document.removeEventListener("pointerdown", down);
      box.removeEventListener("pointerout", out);
    };
  }, []);
  return ref;
}

/** Shared frame: rows are keyed by position because two buckets may carry the same label. */
function TimeChart({ labels, series, kind, format, height }: { labels: string[]; series: Series[]; kind: "bar" | "line" | "area"; format: (n: number) => string; height: number }) {
  const data = labels.map((_, i) => ({ x: String(i), ...Object.fromEntries(series.map((s, k) => [`s${k}`, s.values[i] ?? 0])) }));
  const label = (v: unknown) => labels[Number(v)] ?? "";
  // "31 Dec, 12:21 pm" is too long for the axis: show the day, or the time when every point is from one day.
  const days = new Set(labels.map((l) => l.split(", ")[0]));
  const short = (v: unknown) => { const [day = "", time] = label(v).split(", "); return time && days.size === 1 ? time : day; };
  const top = Math.max(0, ...series.flatMap((s) => s.values));
  // Small counts get whole-number ticks only.
  const ticks = Math.min(4, Math.max(1, Math.floor(top)));
  const box = useTapTooltip();
  return (
    <div ref={box} className="touch-pan-y">
    <Chart
      data={data}
      xKey="x"
      formatXValue={label}
      height={height}
      aria-label={series.map((s) => s.name).join(", ")}
      series={series.map((s, k) => {
        const options = { color: s.color, label: s.name, formatValue: (v: unknown) => format(Number(v ?? 0)) };
        if (kind === "bar") return bar(`s${k}`, options);
        return kind === "area" ? area(`s${k}`, { ...options, curve: "monotone", gradient: true, stroke: true }) : line(`s${k}`, { ...options, curve: "monotone", strokeWidth: 2, dots: labels.length <= 14 });
      })}
      // Always from zero, with a little room so the highest point is not cut.
      yDomain={[0, top === 0 ? 1 : top * 1.08]}
      margin={{ right: 12 }}
      grid={<ChartGrid horizontal tickCount={ticks} />}
      axes={
        <>
          <ChartAxis position="bottom" formatTick={short} maxTicks={labels.length > 14 ? 4 : undefined} />
          <ChartAxis position="left" tickCount={ticks} formatTick={(v) => axisNumber(Number(v), format)} />
        </>
      }
      legend={series.length > 1 ? { position: "top" } : false}
      tooltip
    />
    </div>
  );
}

/** Axis ticks stay short: ₹1,20,000 reads ₹1.2L. The tooltip has the exact value. */
function axisNumber(v: number, format: (n: number) => string) {
  const sample = format(100);
  // Money is held in paise, so format(100) is one rupee.
  return sample.startsWith("₹") ? shortRupees.format(v / 100) : sample.endsWith("%") ? format(v) : compact(v);
}

/** Vertical bars. Tap or hover a bar to read its exact value. */
export function BarChart({ labels, values, name = "Total", format = String, color = CHART[0], height = 240 }: { labels: string[]; values: number[]; name?: string; format?: (n: number) => string; color?: string; height?: number }) {
  return <TimeChart kind="bar" labels={labels} series={[{ name, values, color }]} format={format} height={height} />;
}

/** One measure as a filled line: the lead chart of a dashboard. */
export function AreaChart({ labels, values, name, format = String, color = CHART[0], height = 240 }: { labels: string[]; values: number[]; name: string; format?: (n: number) => string; color?: string; height?: number }) {
  return <TimeChart kind="area" labels={labels} series={[{ name, values, color }]} format={format} height={height} />;
}

/** One or more lines over the same axis. Tap or hover to read every series at that point. */
export function LineChart({ labels, series, format = String, height = 240 }: { labels: string[]; series: Series[]; format?: (n: number) => string; height?: number }) {
  return <TimeChart kind="line" labels={labels} series={series} format={format} height={height} />;
}

// ---- comparisons -------------------------------------------------------------------------------

/** An Astryx progress bar filled with a data colour instead of the accent. */
function DataBar({ label, value, max, color, text }: { label: string; value: number; max: number; color: string; text: string }) {
  return <ProgressBar label={label} value={value} max={max || 1} hasValueLabel formatValueLabel={() => text} style={{ "--color-accent": color } as CSSProperties} />;
}

export type Slice = { label: string; value: number; color?: string };

/** Parts of a whole: the total, then each part with its share. */
export function Shares({ slices, totalLabel, format = String }: { slices: Slice[]; totalLabel: string; format?: (n: number) => string }) {
  const total = slices.reduce((n, s) => n + s.value, 0);
  if (!total) return <ChartEmpty />;
  return (
    <VStack gap={4}>
      <HStack gap={2} align="end">
        <Heading level={2} type="display-3" accessibilityLevel={4}>{format(total)}</Heading>
        <Text type="supporting" color="secondary">{totalLabel}</Text>
      </HStack>
      <VStack gap={3}>
        {slices.map((s, i) => <DataBar key={s.label} label={s.label} value={s.value} max={total} color={s.color ?? chartColor(i)} text={`${format(s.value)} (${Math.round((s.value / total) * 100)}%)`} />)}
      </VStack>
    </VStack>
  );
}

export type BarRow = { label: string; value: number; hint?: ReactNode; color?: string };

/** Ranked rows against the largest one. One measure is one colour, so only pass `color` when it means something. */
export function HBars({ rows, format = String }: { rows: BarRow[]; format?: (n: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 0);
  return (
    <VStack gap={3}>
      {rows.map((r, i) => (
        <VStack key={`${r.label}-${i}`} gap={1}>
          <DataBar label={r.label} value={r.value} max={max} color={r.color ?? CHART[0]} text={format(r.value)} />
          {r.hint && <Text type="supporting" color="secondary">{r.hint}</Text>}
        </VStack>
      ))}
    </VStack>
  );
}

// ---- KPI tile ----------------------------------------------------------------------------------

/** A number with its label, an optional change against the previous period and a one-line hint. */
export function Kpi({ label, value, hint, icon, change }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; change?: number | null | undefined; /** No longer painted: the accent is kept for actions and data. */ color?: string }) {
  return (
    <Card padding={4} className="min-w-0">
      <VStack gap={1}>
        <HStack gap={2} align="center" className="text-muted">
          {icon}
          <Text type="supporting" color="secondary" className="min-w-0">{label}</Text>
        </HStack>
        <HStack gap={2} align="center" wrap="wrap">
          <Heading level={3} type="display-3" accessibilityLevel={3} className="tabular-nums">{value}</Heading>
          {change !== undefined && <Delta value={change} />}
        </HStack>
        {hint && <Text type="supporting" color="secondary" maxLines={2} hasTruncateTooltip={false}>{hint}</Text>}
      </VStack>
    </Card>
  );
}
