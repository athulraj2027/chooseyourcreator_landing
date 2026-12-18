/** "REAL_ESTATE" -> "Real estate" */
export function humanize(value: string | null | undefined) {
  if (!value) return "";
  const text = value.replace(/[_-]+/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const currencyFormats = new Map<string, Intl.NumberFormat>();
function money(currency: string) {
  let f = currencyFormats.get(currency);
  if (!f) {
    try {
      f = new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 });
    } catch {
      f = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
    }
    currencyFormats.set(currency, f);
  }
  return f;
}

/** Amounts the API stores in whole currency units (campaign budgets, rates, `agreedAmount`). */
export function formatMoney(amount: number | null | undefined, currency = "INR") {
  return amount == null ? "—" : money(currency).format(amount);
}

/** Amounts the API stores in paise (`*Paise` fields). */
export function formatPaise(paise: number | null | undefined, currency = "INR") {
  if (paise == null) return "—";
  const value = paise / 100;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }).format(value);
}

export function formatBudget(min: number, max: number, currency = "INR") {
  return min === max ? formatMoney(min, currency) : `${formatMoney(min, currency)} – ${formatMoney(max, currency)}`;
}

export function compact(n: number | null | undefined) {
  if (n == null) return "—";
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function timeAgo(value: string | Date | null | undefined) {
  if (!value) return "";
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 45) return "just now";
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.round(seconds / 86400)}d ago`;
  return formatDate(value);
}

/** A YYYY-MM-DD date plus a number of days, as YYYY-MM-DD. */
export function addDaysIso(value: string, days: number) {
  const d = new Date(`${value}T12:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Days from now until the date (negative once passed). */
export function daysUntil(value: string | null | undefined) {
  if (!value) return null;
  return Math.ceil((new Date(value).getTime() - Date.now()) / 86_400_000);
}

export function bpsToPercent(bps: number) {
  return `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 2)}%`;
}

/** A `<input type="date">` value (YYYY-MM-DD) to an ISO instant at local noon (avoids off-by-one near midnight). */
export function dateInputToIso(value: string, endOfDay = false) {
  if (!value) return undefined;
  const d = new Date(`${value}T${endOfDay ? "23:59:00" : "09:00:00"}`);
  return d.toISOString();
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/** Tailwind classes for a status badge. Greens are good, ambers are waiting, reds are stopped. */
export function statusTone(status: string): "green" | "amber" | "red" | "blue" | "gray" {
  switch (status) {
    case "OPEN":
    case "ACTIVE":
    case "APPROVED":
    case "ACCEPTED":
    case "COMPLETED":
    case "SUCCESS":
    case "PAID":
    case "PUBLISHED":
    case "VERIFIED":
    case "CONNECTED":
    case "RESOLVED":
    case "QUALIFIED":
    case "RELEASED":
      return "green";
    case "PENDING":
    case "PENDING_SIGNATURES":
    case "PENDING_PAYMENT":
    case "APPLIED":
    case "SHORTLISTED":
    case "SUBMITTED":
    case "PAUSED":
    case "PROCESSING":
    case "QUEUED":
    case "AWAITING_BANK_ACCOUNT":
    case "AWAITING_USER":
    case "BLIND_HELD":
    case "IN_PROGRESS":
    case "DUE":
    case "ON_HOLD":
    case "PENDING_REVIEW":
      return "amber";
    case "REJECTED":
    case "CANCELLED":
    case "TERMINATED":
    case "EXPIRED":
    case "FAILED":
    case "DECLINED":
    case "WITHDRAWN":
    case "DISPUTED":
    case "REFUNDED":
    case "REVERSED":
    case "REVOKED":
    case "CHANGES_REQUESTED":
    case "REMOVED":
      return "red";
    case "DRAFT":
    case "CLOSED":
    case "FULL":
    default:
      return "gray";
  }
}
