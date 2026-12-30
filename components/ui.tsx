"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ComponentProps, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, ChevronLeft, Eye, EyeOff, ChevronRight, CircleCheck, Info, Loader2, ShieldCheck, TriangleAlert, Wallet, X, type LucideIcon } from "lucide-react";
import { cn, initials, statusTone, humanize } from "@/lib/format";
import { errorMessage } from "@/lib/api";
import { BudgetPicker, type Scale } from "./BudgetPicker";
import { DatePicker } from "./DatePicker";
import { Dropdown, type DropdownOption } from "./Dropdown";
import { haptic } from "@/lib/haptics";
import { useToast } from "./Toast";

// ---- buttons -------------------------------------------------------------------------------

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger" | "subtle";
  size?: "sm" | "md";
  loading?: boolean;
};

const BUTTON: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "btn-primary",
  ghost: "btn-ghost",
  subtle: "btn border-transparent bg-transparent text-muted hover:bg-wash hover:text-ink",
  danger: "btn border-accent/40 bg-surface text-accent hover:bg-accent/10",
};

export function Button({ variant = "primary", size = "md", loading, disabled, className, children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cn(BUTTON[variant], size === "sm" && "!px-3 !py-1.5 !text-xs", (disabled || loading) && "pointer-events-none opacity-60", className)}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function LinkButton({ href, variant = "ghost", size = "md", className, children }: { href: string; variant?: ButtonProps["variant"]; size?: "sm" | "md"; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={cn(BUTTON[variant ?? "ghost"], size === "sm" && "!px-3 !py-1.5 !text-xs", className)}>
      {children}
    </Link>
  );
}

// ---- form fields ---------------------------------------------------------------------------

const control =
  "w-full rounded-lg border border-ink/10 bg-ink/[0.04] px-3 py-2 text-sm text-ink placeholder:text-muted/70 outline-none transition-colors focus:border-ink disabled:opacity-60 aria-[invalid=true]:border-accent aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-accent/20";

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cn(control, className)} />;
}
export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={4} {...rest} className={cn(control, "resize-y", className)} />;
}
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={cn(control, "pr-8", className)}>
      {children}
    </select>
  );
}

/** Inline message under an input, with an icon. */
export function FieldError({ id, message }: { id?: string; message?: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-xs text-accent">
      <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

export function Field({ label, error, hint, className, required, children }: { /** Shows a small red dot next to the label: the field must be filled. */ required?: boolean | undefined; label?: string; error?: string | undefined; hint?: string; className?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-ink">
          {label}
          {required && <span className="ml-1 inline-block size-1.5 -translate-y-px rounded-full bg-accent align-middle" role="img" aria-label="required" title="Required" />}
        </label>
      )}
      {children(id)}
      {error ? <FieldError id={`${id}-err`} message={error} /> : hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

/** Label + input in one. */
export function TextField({ label, error, hint, className, check, onBlur, onChange, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string | undefined; hint?: string; /** Runs when the user leaves the field; return a message or null. */ check?: (value: string) => string | null }) {
  const [own, setOwn] = useState<string | null>(null);
  const [typed, setTyped] = useState(false);
  const isPassword = rest.type === "password";
  const [reveal, setReveal] = useState(false);
  // A message from the parent (submit or server) shows until the user edits the field again.
  useEffect(() => setTyped(false), [error]);
  // Submitting again re-shows a message that is still current, even if its text did not change.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const form = box.current?.closest("form");
    const show = () => setTyped(false);
    form?.addEventListener("submit", show);
    return () => form?.removeEventListener("submit", show);
  }, []);
  const shown = (typed ? null : error) ?? own ?? undefined;
  return (
    <div ref={box} className={className}>
    <Field label={label} error={shown} hint={hint} required={rest.required}>
      {(id) => (
        <div className="relative">
        <Input
          id={id}
          {...rest}
          type={isPassword && reveal ? "text" : rest.type}
          className={cn(isPassword && "pr-12")}
          aria-invalid={shown ? true : undefined}
          aria-describedby={shown ? `${id}-err` : undefined}
          onChange={(e) => {
            setTyped(true);
            if (own) setOwn(null);
            onChange?.(e);
          }}
          onBlur={(e) => {
            if (check && (e.target.value || own)) setOwn(check(e.target.value));
            onBlur?.(e);
          }}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setReveal((v) => !v)}
            aria-label={reveal ? "Hide password" : "Show password"}
            aria-pressed={reveal}
            className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted hover:text-ink"
          >
            {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
        </div>
      )}
    </Field>
    </div>
  );
}

export function TextAreaField({ label, error, hint, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string | undefined; hint?: string }) {
  return (
    <Field label={label} error={error} hint={hint} className={className} required={rest.required}>
      {(id) => <Textarea id={id} aria-invalid={error ? true : undefined} {...rest} />}
    </Field>
  );
}

/**
 * A labelled dropdown (the app's own, see components/Dropdown.tsx). `onChange` receives `{ target: { value } }`,
 * so existing handlers written for a native select keep working.
 */
export function SelectField({ label, error, hint, options, placeholder, className, value, onChange, disabled , required}: { required?: boolean | undefined; label?: string; error?: string | undefined; hint?: string; options: DropdownOption[]; placeholder?: string; className?: string; value: string; onChange: (e: { target: { value: string } }) => void; disabled?: boolean }) {
  return (
    <Field label={label} error={error} hint={hint} className={className} required={required}>
      {(id) => (
        <Dropdown
          id={id}
          label={label}
          value={value}
          disabled={disabled}
          invalid={!!error}
          placeholder={placeholder ?? "Select…"}
          // A placeholder row lets the user clear the choice, like the native "Select…" option.
          options={placeholder !== undefined ? [{ value: "", label: placeholder }, ...options] : options}
          onChange={(v) => onChange({ target: { value: v } })}
        />
      )}
    </Field>
  );
}

/** A labelled date field using the app's calendar (components/DatePicker.tsx). Values are "YYYY-MM-DD". */
export function DateField({ label, error, hint, className, value, onChange, min, max, clearable , required}: { required?: boolean | undefined; label?: string; error?: string | undefined; hint?: string; className?: string; value: string; onChange: (value: string) => void; min?: string | undefined; max?: string | undefined; clearable?: boolean }) {
  return (
    <Field label={label} error={error} hint={hint} className={className} required={required}>
      {(id) => <DatePicker id={id} label={label} value={value} onChange={onChange} min={min} max={max} clearable={clearable} invalid={!!error} />}
    </Field>
  );
}

/** A labelled budget field: a scroll wheel in thousands (components/BudgetPicker.tsx). Values are digit strings, "" when not set. */
export function BudgetField({ label, error, hint, className, value, onChange, currency, optional, min, max , required}: { required?: boolean | undefined; /** Bounds for a min/max pair: the wheel only offers amounts in this range. */ min?: number | undefined; max?: number | undefined; label?: string; error?: string | undefined; hint?: string; className?: string; value: string; onChange: (value: string) => void; currency?: string | undefined; optional?: boolean }) {
  return (
    <Field label={label} error={error} hint={hint} className={className} required={required}>
      {(id) => <BudgetPicker id={id} label={label} value={value} onChange={onChange} currency={currency} optional={optional} invalid={!!error} min={min} max={max} />}
    </Field>
  );
}

/** A labelled whole-number field on a scroll wheel, e.g. how many creators. Values are digit strings. */
export function CountField({ label, error, hint, className, value, onChange, min = 1, max = 500, initial = 1, unit , required}: { required?: boolean | undefined; label?: string; error?: string | undefined; hint?: string; className?: string; value: string; onChange: (value: string) => void; min?: number; max?: number; initial?: number; unit: string }) {
  return (
    <Field label={label} error={error} hint={hint} className={className} required={required}>
      {(id) => <BudgetPicker id={id} label={label} value={value} onChange={onChange} count={{ min, max, initial, unit }} invalid={!!error} />}
    </Field>
  );
}

/** A labelled optional limit on a scroll wheel (followers, average views, engagement %). Values are digit strings, "" for no limit. */
export function ScaleField({ label, error, hint, className, value, onChange, scale, min, max }: { label?: string; error?: string | undefined; hint?: string; className?: string; value: string; onChange: (value: string) => void; scale: Scale; /** Bounds for a min/max pair: the wheel only offers numbers in this range. */ min?: number | undefined; max?: number | undefined }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(id) => <BudgetPicker id={id} label={label} value={value} onChange={onChange} scale={scale} optional invalid={!!error} min={min} max={max} />}
    </Field>
  );
}

/** Toggleable pills for picking several values (niches, platforms). */
export function ChipSelect({ label, options, value, onChange, max, error }: { label?: string; options: { value: string; label: string }[]; value: string[]; onChange: (next: string[]) => void; max?: number; error?: string | undefined }) {
  return (
    <div className="space-y-1.5">
      {label && <p className="text-xs font-medium">{label}</p>}
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = value.includes(o.value);
          const blocked = !on && max !== undefined && value.length >= max;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              disabled={blocked}
              onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                on ? "border-brand bg-brand text-on-ink" : "border-ink/10 bg-ink/[0.04] text-muted hover:border-ink/40 hover:text-ink",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      <FieldError message={error} />
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-10 shrink-0 cursor-pointer rounded-full transition-colors", checked ? "bg-ink" : "bg-line")}
      >
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-surface shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
      </button>
    </label>
  );
}

// ---- display -------------------------------------------------------------------------------

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("card p-5", className)}>{children}</div>;
}

const TONES = {
  green: "bg-green-500/12 text-green-700 dark:text-green-400",
  amber: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  red: "bg-accent/12 text-accent",
  blue: "bg-pop-soft text-pop-dark dark:text-pop",
  gray: "bg-wash text-muted ring-1 ring-line",
};

export function Badge({ tone = "gray", children, className }: { tone?: keyof typeof TONES; children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium", TONES[tone], className)}>{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={statusTone(status)}>{humanize(status)}</Badge>;
}

export function Avatar({ name, src, size = 36, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  const style = { width: size, height: size, fontSize: Math.max(10, size / 2.7) };
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" style={style} className={cn("shrink-0 rounded-full bg-wash object-cover", className)} />;
  }
  return (
    <span style={style} className={cn("grid shrink-0 place-items-center rounded-full bg-pop-soft font-semibold text-pop-dark dark:text-pop", className)}>
      {initials(name) || "?"}
    </span>
  );
}

export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between text-xs text-muted">
        {label}
        {icon}
      </div>
      <p className="h-display mt-1.5 text-2xl">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, actionsBelow }: { title: string; subtitle?: ReactNode; actions?: ReactNode; /** Put the actions in their own row under the heading instead of beside it. */ actionsBelow?: boolean }) {
  return (
    <div className={cn("mb-6 flex flex-wrap gap-3", actionsBelow ? "flex-col" : "items-end justify-between")}>
      <div>
        <h1 className="h-display text-2xl sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold">{children}</h2>
      {actions}
    </div>
  );
}

export function DefinitionList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-xs text-muted">{k}</dt>
          <dd className="mt-0.5 break-words">{v || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Tags({ values }: { values: string[] }) {
  if (!values.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {values.map((v) => (
        <span key={v} className="rounded-full bg-wash px-2.5 py-0.5 text-[11px] text-muted ring-1 ring-line">
          {humanize(v)}
        </span>
      ))}
    </div>
  );
}

// ---- states --------------------------------------------------------------------------------

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-5 animate-spin text-muted", className)} aria-label="Loading" />;
}

/** A grey placeholder block that pulses while content loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-line/70 motion-reduce:animate-none", className)} />;
}

function SkeletonCard() {
  return (
    <div className="card space-y-3 p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-5/6" />
      <div className="flex gap-2 pt-1">
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line p-3">
      <Skeleton className="size-10 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-1/2" />
        <Skeleton className="h-3 w-3/4" />
      </div>
      <Skeleton className="hidden h-6 w-16 rounded-full sm:block" />
    </div>
  );
}

/** Loading placeholder: a grid of cards (default) or a stack of rows. With a `label` it falls back to a spinner. */
export function Loading({ label, variant = "cards" }: { label?: string; variant?: "cards" | "rows" }) {
  if (label) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
        <Spinner />
        {label}
      </div>
    );
  }
  return (
    <div role="status" aria-label="Loading" aria-busy="true">
      {variant === "rows" ? (
        <div className="space-y-2.5">{Array.from({ length: 4 }, (_, i) => <SkeletonRow key={i} />)}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} />)}</div>
      )}
    </div>
  );
}

/** A whole-page placeholder (title + content) for route transitions and the first paint. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading page" aria-busy="true">
      <div className="mb-6 space-y-2.5">
        <Skeleton className="h-8 w-48 sm:w-64" />
        <Skeleton className="h-3.5 w-64 max-w-full" />
      </div>
      <Loading />
    </div>
  );
}

/** Shows an error as a toast at the top centre of the screen (renders nothing itself). Fires once per new error. */
export function ErrorToast({ error, message }: { error: unknown; message?: string | undefined }) {
  const toast = useToast();
  useEffect(() => {
    if (error) toast.error(message ?? errorMessage(error));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);
  return null;
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm">
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-accent" />
      <div className="flex-1">
        <p>{errorMessage(error)}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="mt-1 cursor-pointer text-xs font-medium underline">
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function Empty({ title, text, action, icon }: { title: string; text?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
      {icon && <div className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-wash text-muted">{icon}</div>}
      <p className="font-medium">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/** Renders loading / error / empty states around a query, then `children(data)`. */
export function QueryState<T>({
  query,
  isEmpty,
  empty,
  children,
}: {
  query: { data: T | undefined; error: unknown; isPending: boolean; refetch: () => unknown };
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <Loading />;
  if (query.error || query.data === undefined) return <ErrorBox error={query.error ?? new Error("No data")} onRetry={() => void query.refetch()} />;
  if (isEmpty?.(query.data)) return <>{empty}</>;
  return <>{children(query.data)}</>;
}

export function Pagination({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-center gap-3 text-sm">
      <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <ChevronLeft className="size-4" /> Prev
      </Button>
      <span className="text-muted">
        Page {page} of {totalPages}
      </span>
      <Button variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
        Next <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number | undefined }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div className="mb-5 border-b border-line">
    <div role="tablist" className="no-scrollbar -mb-px flex gap-1 overflow-x-auto overflow-y-hidden">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
            value === t.id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink",
          )}
        >
          {t.label}
          {t.count !== undefined && t.count > 0 && <span className="ml-1.5 rounded-full bg-wash px-1.5 text-[11px] ring-1 ring-line">{t.count}</span>}
        </button>
      ))}
    </div>
    </div>
  );
}

// ---- modal ---------------------------------------------------------------------------------

/**
 * What a modal is for decides its colour, so people can tell at a glance whether they are
 * confirming something risky, paying, or just filling a form.
 *   default: neutral · info: forms and details · success: a positive action · warning: needs care
 *   danger: destructive · money: payments and plans · security: identity checks
 */
export type ModalTone = "default" | "info" | "success" | "warning" | "danger" | "money" | "security";
const MODAL_TONES: Record<ModalTone, { title: string; head: string; chip: string; icon: LucideIcon | null }> = {
  default: { title: "", head: "", chip: "", icon: null },
  info: { title: "text-blue-700 dark:text-blue-300", head: "bg-blue-500/[0.06]", chip: "bg-blue-500/15 text-blue-600 dark:text-blue-400", icon: Info },
  success: { title: "text-green-700 dark:text-green-300", head: "bg-green-500/[0.06]", chip: "bg-green-500/15 text-green-600 dark:text-green-400", icon: CircleCheck },
  warning: { title: "text-amber-700 dark:text-amber-300", head: "bg-amber-500/[0.07]", chip: "bg-amber-500/15 text-amber-600 dark:text-amber-400", icon: TriangleAlert },
  danger: { title: "text-red-700 dark:text-red-300", head: "bg-red-500/[0.06]", chip: "bg-red-500/15 text-red-600 dark:text-red-400", icon: TriangleAlert },
  money: { title: "text-teal-700 dark:text-teal-300", head: "bg-teal-500/[0.06]", chip: "bg-teal-500/15 text-teal-600 dark:text-teal-400", icon: Wallet },
  security: { title: "text-indigo-700 dark:text-indigo-300", head: "bg-indigo-500/[0.06]", chip: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400", icon: ShieldCheck },
};

export function Modal({ open, onClose, title, children, footer, wide, xl, tone = "default" }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean; /** Even wider, for long forms. */ xl?: boolean; /** Colour theme by purpose, see ModalTone. */ tone?: ModalTone }) {
  const ref = useRef<HTMLDivElement>(null);

  const t = MODAL_TONES[tone];
  const ToneIcon = t.icon;
  const [leaving, setLeaving] = useState(false);
  const drag = useRef<{ y: number; dy: number } | null>(null);

  /** On phones the sheet slides back down before it goes away, like an iPhone sheet. */
  const requestClose = () => {
    if (leaving) return;
    if (window.matchMedia("(min-width: 640px)").matches) return onClose();
    setLeaving(true);
    setTimeout(() => {
      setLeaving(false);
      onClose();
    }, 220);
  };
  const closeRef = useRef(requestClose);
  closeRef.current = requestClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    haptic("tap");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Drag the top of the sheet down to dismiss it (phones).
  const dragStart = (e: React.PointerEvent) => {
    if (window.matchMedia("(min-width: 640px)").matches || (e.target as HTMLElement).closest("button")) return;
    drag.current = { y: e.clientY, dy: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const dragMove = (e: React.PointerEvent) => {
    if (!drag.current || !ref.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y);
    ref.current.style.transition = "none";
    ref.current.style.translate = `0 ${drag.current.dy}px`;
  };
  const dragEnd = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || !ref.current) return;
    ref.current.style.transition = "translate 0.2s ease-out";
    if (d.dy > 110) {
      ref.current.style.translate = "0 100%";
      setTimeout(onClose, 200);
    } else ref.current.style.translate = "0 0";
  };

  if (!open) return null;
  // Portal to <body>: a `fixed` overlay inside an ancestor with backdrop-filter/transform (the blurred top bar) would be sized to that ancestor, not the screen.
  return createPortal(
    <div className={cn("sheet-fade fixed inset-0 z-[100] grid place-items-end bg-black/50 transition-opacity duration-200 sm:place-items-center sm:backdrop-blur-[2px]", leaving && "opacity-0")} onMouseDown={(e) => e.target === e.currentTarget && requestClose()}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn("sheet-in flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-[28px] border border-line bg-surface shadow-2xl outline-none transition-[translate] duration-200 sm:rounded-3xl", leaving && "max-sm:translate-y-full", xl ? "sm:max-w-4xl" : wide ? "sm:max-w-2xl" : "sm:max-w-md")}
      >
        <div className={cn("touch-none sm:touch-auto", t.head)} onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd}>
          <div className="mx-auto mt-2 h-1.5 w-11 rounded-full bg-line sm:hidden" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 sm:py-4">
            <h2 className={cn("h-display flex min-w-0 items-center gap-2.5 text-lg", t.title)}>
              {ToneIcon && <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", t.chip)}><ToneIcon className="size-4" /></span>}
              <span className="min-w-0">{title}</span>
            </h2>
            <button type="button" onClick={requestClose} aria-label="Close" className="grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-wash hover:text-ink">
              <X className="size-4" />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, text, confirmLabel = "Confirm", danger, loading, tone }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; text: ReactNode; confirmLabel?: string; danger?: boolean; loading?: boolean; /** Overrides the colour: red when `danger`, amber otherwise. */ tone?: ModalTone }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      tone={tone ?? (danger ? "danger" : "warning")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? "danger" : "primary"} loading={loading ?? false} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm text-muted">{text}</div>
    </Modal>
  );
}

/**
 * A button that asks first. Use it for anything critical or hard to undo (signing, paying, accepting, declining,
 * removing, unfollowing): the click opens a confirmation, and `onConfirm` runs only when the person agrees.
 */
export function ConfirmButton({ confirm, onConfirm, children, ...button }: Omit<ButtonProps, "onClick"> & { confirm: { title: string; text: ReactNode; confirmLabel?: string; tone?: ComponentProps<typeof ConfirmModal>["tone"] }; onConfirm: () => void }) {
  const [open, setOpen] = useState(false);
  const danger = button.variant === "danger";
  return (
    <>
      <Button {...button} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <ConfirmModal
        open={open}
        onClose={() => setOpen(false)}
        danger={danger}
        title={confirm.title}
        text={confirm.text}
        confirmLabel={confirm.confirmLabel ?? (typeof children === "string" ? children : "Confirm")}
        tone={confirm.tone}
        onConfirm={() => {
          setOpen(false);
          onConfirm();
        }}
      />
    </>
  );
}
