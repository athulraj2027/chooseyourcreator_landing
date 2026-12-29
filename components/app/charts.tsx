"use client";

import { useId, useState, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/format";

/** Series colours, defined in globals.css so they follow the light and dark themes. */
export const CHART = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)"] as const;
export const chartColor = (i: number) => CHART[i % CHART.length]!;

// ---- frames ------------------------------------------------------------------------------------

export function ChartCard({ title, subtitle, actions, className, children }: { title: string; subtitle?: string; actions?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn("card min-w-0 p-4 sm:p-5", className)}>
      <div className="mb-4 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function ChartEmpty({ text = "No data for these filters yet." }: { text?: string }) {
  return <p className="grid min-h-32 place-items-center rounded-lg border border-dashed border-line px-4 text-center text-sm text-muted">{text}</p>;
}

/** Up / down change against the previous period. */
export function Delta({ value }: { value: number | null }) {
  if (value === null) return null;
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium", up ? "bg-green-500/12 text-green-700 dark:text-green-400" : "bg-accent/12 text-accent")}>
      <Icon className="size-3" />
      {Math.abs(value)}%
    </span>
  );
}

// ---- bar chart ---------------------------------------------------------------------------------

/** Vertical bars. Tap (or hover) a bar to read its exact value, so nothing depends on hover. */
export function BarChart({ labels, values, format = String, color = CHART[0], height = 176 }: { labels: string[]; values: number[]; format?: (n: number) => string; color?: string; height?: number }) {
  const [picked, setPicked] = useState<number | null>(null);
  const max = Math.max(...values, 0) || 1;
  const shown = picked ?? values.length - 1;
  const every = Math.ceil(values.length / 6);
  return (
    <div>
      <p className="mb-2 min-h-5 text-xs text-muted" aria-live="polite">
        {labels[shown]} · <b className="text-sm text-ink">{format(values[shown] ?? 0)}</b>
      </p>
      <div className="relative" style={{ height }}>
        {[0, 1, 2, 3].map((i) => <span key={i} aria-hidden className="absolute inset-x-0 border-t border-dashed border-line" style={{ top: `${i * 33.33}%` }} />)}
        <div className="absolute inset-0 flex items-end gap-1">
          {values.map((v, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${labels[i]}: ${format(v)}`}
              onClick={() => setPicked(i === picked ? null : i)}
              onMouseEnter={() => setPicked(i)}
              onMouseLeave={() => setPicked(null)}
              className="group flex h-full min-w-0 flex-1 cursor-pointer items-end"
            >
              <span
                className={cn("block w-full rounded-t-md transition-opacity", i === shown ? "opacity-100" : "opacity-55 group-hover:opacity-80")}
                style={{ height: `${v > 0 ? Math.max((v / max) * 100, 3) : 0}%`, background: color }}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex gap-1 text-[10px] text-muted">
        {labels.map((l, i) => <span key={i} className="min-w-0 flex-1 truncate text-center">{i % every === 0 ? l : ""}</span>)}
      </div>
    </div>
  );
}

// ---- line / area chart -------------------------------------------------------------------------

export type Series = { name: string; values: number[]; color: string };

/**
 * A smooth curve through every point (monotone cubic). It never swings past the values on either side,
 * so a flat stretch stays flat and the line cannot dip below zero between two points.
 */
function smoothPath(points: [number, number][]) {
  const slopes = points.slice(1).map(([x1, y1], i) => (y1 - points[i]![1]) / (x1 - points[i]![0]));
  const tangents = points.map((_, i) => {
    const before = slopes[i - 1] ?? slopes[i] ?? 0;
    const after = slopes[i] ?? before;
    // A peak or a trough is flat; otherwise the harmonic mean keeps the curve from overshooting.
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  const f = (v: number) => v.toFixed(2);
  return points
    .map(([px, py], i) => {
      if (!i) return `M${f(px)} ${f(py)}`;
      const [qx, qy] = points[i - 1]!;
      const third = (px - qx) / 3;
      return `C${f(qx + third)} ${f(qy + tangents[i - 1]! * third)} ${f(px - third)} ${f(py - tangents[i]! * third)} ${f(px)} ${f(py)}`;
    })
    .join(" ");
}

/** One or more smooth lines over the same x axis. The first series gets a fading fill. Tap or drag to read values. */
export function LineChart({ labels, series, format = String, height = 176 }: { labels: string[]; series: Series[]; format?: (n: number) => string; height?: number }) {
  const [picked, setPicked] = useState<number | null>(null);
  const fillId = useId();
  const n = labels.length;
  const max = Math.max(...series.flatMap((s) => s.values), 0) || 1;
  const x = (i: number) => (n === 1 ? 150 : (i / (n - 1)) * 300);
  const y = (v: number) => 112 - (v / max) * 104;
  const path = (values: number[]) => smoothPath(values.map((v, i) => [x(i), y(v)]));
  const left = (i: number) => `${n === 1 ? 50 : (i / (n - 1)) * 100}%`;
  const shown = picked ?? n - 1;
  const every = Math.ceil(n / 6);

  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    setPicked(Math.round(ratio * (n - 1)));
  };

  return (
    <div>
      <div className="mb-2 flex min-h-5 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted" aria-live="polite">
        <span>{labels[shown]}</span>
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5">
            <i className="size-2 rounded-full" style={{ background: s.color }} />
            {s.name} <b className="text-sm text-ink">{format(s.values[shown] ?? 0)}</b>
          </span>
        ))}
      </div>
      <div className="relative touch-pan-y select-none" style={{ height }} onPointerDown={pick} onPointerMove={(e) => e.buttons || e.pointerType === "mouse" ? pick(e) : undefined} onPointerLeave={() => setPicked(null)}>
        <svg viewBox="0 0 300 120" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" role="img" aria-label="Line chart">
          {[8, 34, 60, 86, 112].map((gy) => <line key={gy} x1="0" x2="300" y1={gy} y2={gy} stroke="var(--line)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />)}
          {series[0] && n > 1 && (
            <>
              <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={series[0].color} stopOpacity="0.32" />
                <stop offset="100%" stopColor={series[0].color} stopOpacity="0" />
              </linearGradient>
              <path d={`${path(series[0].values)} L300 112 L0 112 Z`} fill={`url(#${fillId})`} />
            </>
          )}
          {series.map((s) => <path key={s.name} d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
        </svg>
        {picked !== null && <span aria-hidden className="absolute inset-y-0 w-px bg-ink/25" style={{ left: left(picked) }} />}
        {/* A dot on the latest value, which moves to the picked one while reading the chart. */}
        {n > 0 && series.map((s) => (
          <span key={s.name} aria-hidden className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface" style={{ left: left(shown), top: `${(y(s.values[shown] ?? 0) / 120) * 100}%`, background: s.color }} />
        ))}
      </div>
      <div className="mt-1.5 flex text-[10px] text-muted">
        {labels.map((l, i) => <span key={i} className="min-w-0 flex-1 truncate text-center">{i % every === 0 ? l : ""}</span>)}
      </div>
    </div>
  );
}

// ---- donut -------------------------------------------------------------------------------------

export type Slice = { label: string; value: number; color?: string };

/** Share of a whole, with the legend beside it (below on a phone). */
export function Donut({ slices, centerLabel, format = String }: { slices: Slice[]; centerLabel: string; format?: (n: number) => string }) {
  const total = slices.reduce((n, s) => n + s.value, 0);
  const R = 15.915;
  let offset = 25; // start at 12 o'clock
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative size-36 shrink-0">
        <svg viewBox="0 0 42 42" className="size-full -rotate-0" role="img" aria-label={`${centerLabel}: ${total}`}>
          <circle cx="21" cy="21" r={R} fill="none" stroke="var(--line)" strokeWidth="5" />
          {slices.map((s, i) => {
            const len = total ? (s.value / total) * 100 : 0;
            const el = <circle key={s.label} cx="21" cy="21" r={R} fill="none" stroke={s.color ?? chartColor(i)} strokeWidth="5" strokeDasharray={`${Math.max(len - 0.6, 0)} ${100 - Math.max(len - 0.6, 0)}`} strokeDashoffset={offset} />;
            offset -= len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="h-display max-w-[5.5rem] truncate text-lg leading-none">{format(total)}</p>
            <p className="mt-1 text-[11px] text-muted">{centerLabel}</p>
          </div>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-1.5 text-sm">
        {slices.map((s, i) => (
          <li key={s.label} className="flex items-center gap-2">
            <i className="size-2.5 shrink-0 rounded-full" style={{ background: s.color ?? chartColor(i) }} />
            <span className="min-w-0 flex-1 truncate">{s.label}</span>
            <span className="font-medium tabular-nums">{format(s.value)}</span>
            <span className="w-9 text-right text-xs tabular-nums text-muted">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---- horizontal bars ---------------------------------------------------------------------------

export type BarRow = { label: string; value: number; hint?: ReactNode; color?: string };

/** Ranked rows with a proportional bar. Good for funnels, top lists and platform splits. */
export function HBars({ rows, format = String }: { rows: BarRow[]; format?: (n: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 0) || 1;
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 font-medium tabular-nums">{format(r.value)}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-wash ring-1 ring-line">
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${r.value > 0 ? Math.max((r.value / max) * 100, 2) : 0}%`, background: r.color ?? chartColor(i) }} />
          </div>
          {r.hint && <p className="mt-0.5 text-xs text-muted">{r.hint}</p>}
        </li>
      ))}
    </ul>
  );
}

// ---- stacked bar -------------------------------------------------------------------------------

/** A single bar split into outcomes, with a legend. */
export function StackedBar({ parts }: { parts: Slice[] }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  if (!total) return <ChartEmpty />;
  return (
    <div>
      <div className="flex h-4 overflow-hidden rounded-full bg-wash ring-1 ring-line" role="img" aria-label={parts.map((p) => `${p.label} ${p.value}`).join(", ")}>
        {parts.map((p, i) => p.value > 0 && <span key={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.color ?? chartColor(i) }} />)}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center gap-2">
            <i className="size-2.5 shrink-0 rounded-full" style={{ background: p.color ?? chartColor(i) }} />
            <span className="min-w-0 flex-1 truncate text-muted">{p.label}</span>
            <b className="tabular-nums">{p.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---- KPI tile ----------------------------------------------------------------------------------

/** A number box with a coloured icon chip, an optional change badge and a one-line hint. */
export function Kpi({ label, value, hint, icon, color = CHART[0], change }: { label: string; value: ReactNode; hint?: ReactNode; icon: ReactNode; color?: string; change?: number | null | undefined }) {
  return (
    <div className="card min-w-0 p-3.5 sm:p-4">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg text-white" style={{ background: color }}>{icon}</span>
        <p className="min-w-0 flex-1 text-xs leading-tight text-muted">{label}</p>
      </div>
      <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <p className="h-display truncate text-[22px] leading-none sm:text-2xl">{value}</p>
        {change !== undefined && <Delta value={change} />}
      </div>
      {hint && <p className="mt-1.5 line-clamp-2 text-xs text-muted">{hint}</p>}
    </div>
  );
}
