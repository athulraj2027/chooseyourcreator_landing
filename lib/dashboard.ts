import type { Platform } from "./types";

// ---- filters ---------------------------------------------------------------------------------

export type Period = "7d" | "30d" | "90d" | "365d" | "all" | "custom";

export type DashboardFilters = {
  period: Period;
  /** YYYY-MM-DD, used when `period` is "custom". */
  from: string;
  to: string;
  platform: "" | Platform;
  agreementStatus: string;
  compensation: string;
  /** A campaign id; only brands pick one (creators never see this filter). */
  campaign: string;
};

export const DEFAULT_FILTERS: DashboardFilters = { period: "30d", from: "", to: "", platform: "", agreementStatus: "", compensation: "", campaign: "" };

export const PERIODS: { id: Period; label: string }[] = [
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
  { id: "365d", label: "1 year" },
  { id: "all", label: "All time" },
  { id: "custom", label: "Custom" },
];

/** How many filters differ from the defaults (shown as a count on the Filters button). */
export function activeFilterCount(f: DashboardFilters) {
  return [f.platform, f.agreementStatus, f.compensation, f.campaign].filter(Boolean).length + (f.period !== DEFAULT_FILTERS.period ? 1 : 0);
}

// ---- date ranges -----------------------------------------------------------------------------

export type Range = { from: Date | null; to: Date };

const DAY = 86_400_000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

export function rangeOf(f: DashboardFilters, now = new Date()): Range {
  if (f.period === "all") return { from: null, to: endOfDay(now) };
  if (f.period === "custom") {
    const from = f.from ? startOfDay(new Date(`${f.from}T00:00:00`)) : null;
    const to = f.to ? endOfDay(new Date(`${f.to}T00:00:00`)) : endOfDay(now);
    return { from, to };
  }
  const days = f.period === "7d" ? 7 : f.period === "30d" ? 30 : f.period === "90d" ? 90 : 365;
  return { from: startOfDay(new Date(now.getTime() - (days - 1) * DAY)), to: endOfDay(now) };
}

/** The window of the same length that ends right before `range` starts, or null for open-ended ranges. */
export function previousRange(range: Range): Range | null {
  if (!range.from) return null;
  const length = range.to.getTime() - range.from.getTime();
  return { from: new Date(range.from.getTime() - length - 1), to: new Date(range.from.getTime() - 1) };
}

export function inRange(value: string | null | undefined, range: Range) {
  if (!value) return false;
  const t = new Date(value).getTime();
  return t <= range.to.getTime() && (range.from === null || t >= range.from.getTime());
}

/** Percentage change from `before` to `now`; null when there is nothing to compare with. */
export function delta(now: number, before: number | null) {
  if (before === null || before === 0) return null;
  return Math.round(((now - before) / before) * 100);
}

// ---- time buckets ----------------------------------------------------------------------------

export type Bucket = { start: Date; end: Date; label: string };
export type BucketUnit = "day" | "week" | "month";

const SHORT_DAY = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const SHORT_MONTH = new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit" });

/** Splits a range into at most ~14 equal buckets: days for a week, weeks up to a quarter, months beyond. */
export function makeBuckets(range: Range, earliest: Date): Bucket[] {
  const from = range.from ?? startOfDay(earliest);
  const days = Math.max(1, Math.ceil((range.to.getTime() - from.getTime()) / DAY));
  const unit: BucketUnit = days <= 14 ? "day" : days <= 100 ? "week" : "month";
  const out: Bucket[] = [];
  let cursor = startOfDay(from);
  if (unit === "month") cursor = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  let guard = 0;
  while (cursor.getTime() <= range.to.getTime() && guard++ < 60) {
    const next = unit === "day" ? new Date(cursor.getTime() + DAY) : unit === "week" ? new Date(cursor.getTime() + 7 * DAY) : new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    out.push({ start: cursor, end: new Date(next.getTime() - 1), label: unit === "month" ? SHORT_MONTH.format(cursor) : SHORT_DAY.format(cursor) });
    cursor = next;
  }
  // A long "all time" history would give an unreadable axis: keep the latest 24 buckets.
  return out.slice(-24);
}

/** Sums `value(item)` of the items whose `at(item)` falls into each bucket. */
export function sumByBucket<T>(items: T[], buckets: Bucket[], at: (item: T) => string | null | undefined, value: (item: T) => number = () => 1) {
  const sums = buckets.map(() => 0);
  for (const item of items) {
    const when = at(item);
    if (!when) continue;
    const t = new Date(when).getTime();
    const i = buckets.findIndex((b) => t >= b.start.getTime() && t <= b.end.getTime());
    if (i >= 0) sums[i]! += value(item);
  }
  return sums;
}

// ---- small helpers ---------------------------------------------------------------------------

export const sum = <T>(items: T[], value: (item: T) => number | null | undefined) => items.reduce((n, item) => n + (value(item) ?? 0), 0);

export function countBy<T>(items: T[], key: (item: T) => string) {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return counts;
}

export function sumBy<T>(items: T[], key: (item: T) => string, value: (item: T) => number) {
  const totals = new Map<string, number>();
  for (const item of items) totals.set(key(item), (totals.get(key(item)) ?? 0) + value(item));
  return totals;
}

export const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : null);
