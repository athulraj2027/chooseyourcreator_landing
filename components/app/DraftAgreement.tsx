"use client";

import { useRef, useState } from "react";
import { Plus, ShieldCheck, Trash2 } from "lucide-react";
import { formatsFor } from "@/components/app/FormatPicker";
import { LegalText, Paper } from "@/components/app/LegalText";
import { Badge, BudgetField, Button, CountField, DateField, Modal, QueryState, SelectField, TextAreaField, TextField } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { dateInputToIso, humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { startOAuth } from "@/lib/oauth";
import { useAction, useApi } from "@/lib/query";
import { useDirty } from "@/lib/useDirty";
import type { AgreementDetail, AgreementText, PlatformTerms } from "@/lib/types";

export type DraftRef = { applicationId: string } | { invitationId: string };

type Row = { format: string; title: string; quantity: string; dueDate: string; instructions: string };

type Values = {
  compensationType: string;
  agreedAmount: string;
  barterDescription: string;
  paymentSchedule: string;
  usageRights: string;
  exclusivityDays: string;
  exclusivityCategory: string;
  maxRevisions: string;
  autoApproveDays: string;
  customClauses: string;
  productName: string;
  brandAddress: string;
  startDate: string;
  endDate: string;
  deliverables: Row[];
};

type Defaults = {
  campaignTitle: string;
  targetPlatform: string;
  currency: string;
  compensationType: string;
  agreedAmount: number;
  startDate: string;
  endDate: string;
  deliverables: { format: string; title: string; quantity: number; instructions: string | null }[];
};

/** An ISO time as the "YYYY-MM-DD" a date field holds, in the reader's own time zone. */
function day(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function fromDefaults(d: Defaults): Values {
  const endDate = day(d.endDate);
  return {
    compensationType: d.compensationType,
    agreedAmount: d.agreedAmount ? String(d.agreedAmount) : "",
    barterDescription: "",
    paymentSchedule: d.compensationType === "BARTER" ? "BARTER_ONLY" : "ON_COMPLETION",
    usageRights: "ORGANIC_ONLY",
    exclusivityDays: "0",
    exclusivityCategory: "",
    maxRevisions: "2",
    autoApproveDays: "5",
    customClauses: "",
    productName: "",
    brandAddress: "",
    startDate: day(d.startDate),
    endDate,
    deliverables: (d.deliverables.length ? d.deliverables : [{ format: "", title: "", quantity: 1, instructions: null }]).map((x) => ({
      format: x.format,
      title: x.title,
      quantity: String(x.quantity),
      dueDate: endDate,
      instructions: x.instructions ?? "",
    })),
  };
}

function fromAgreement(a: AgreementDetail): Values {
  // The agreement stores one line per item ("Reel (#2)"); the form edits them as one line with a count.
  const rows = new Map<string, Row>();
  for (const d of a.deliverables) {
    const title = d.title.replace(/ \(#\d+\)$/, "");
    const row = { format: d.format, title, quantity: "1", dueDate: day(d.dueDate), instructions: d.instructions ?? "" };
    const key = JSON.stringify(row);
    const seen = rows.get(key);
    if (seen) seen.quantity = String(Number(seen.quantity) + 1);
    else rows.set(key, row);
  }
  return {
    compensationType: a.compensationType,
    agreedAmount: a.agreedAmount ? String(a.agreedAmount) : "",
    barterDescription: a.barterDescription ?? "",
    paymentSchedule: a.paymentSchedule,
    usageRights: a.usageRights,
    exclusivityDays: String(a.exclusivityDays),
    exclusivityCategory: a.exclusivityCategory ?? "",
    maxRevisions: String(a.maxRevisions),
    autoApproveDays: String(a.autoApproveDays),
    customClauses: a.customClauses ?? "",
    productName: a.document.vars.product ?? "",
    brandAddress: a.document.vars.brandAddress ?? "",
    startDate: day(a.startDate),
    endDate: day(a.endDate),
    deliverables: [...rows.values()],
  };
}

/**
 * The brand writes (or revises) an agreement: every term is editable, and sending it signs it.
 * Pass `agreement` to revise one, or `source` to draft from an application or invitation.
 */
export function DraftAgreementModal({ source, agreement, onClose }: { source?: DraftRef; agreement?: AgreementDetail; onClose: () => void }) {
  const title = agreement ? "Revise the draft" : "Create the agreement";
  const defaults = useApi<{ defaults: Defaults }>("/agreements/draft-defaults", source, { enabled: !agreement, staleTime: 0 });
  if (agreement) {
    return <DraftForm title={title} initial={fromAgreement(agreement)} platform={agreement.targetPlatform} currency={agreement.currency} agreement={agreement} onClose={onClose} />;
  }
  const d = defaults.data?.defaults;
  if (d && !defaults.isFetching) {
    return <DraftForm title={title} initial={fromDefaults(d)} platform={d.targetPlatform} currency={d.currency} source={source} onClose={onClose} />;
  }
  return (
    <Modal open onClose={onClose} title={title} tone="info">
      <QueryState query={defaults}>{() => <p className="text-sm text-muted">Loading…</p>}</QueryState>
    </Modal>
  );
}

function DraftForm({ title, initial, platform, currency, source, agreement, onClose }: { title: string; initial: Values; platform: string; currency: string; source?: DraftRef | undefined; agreement?: AgreementDetail | undefined; onClose: () => void }) {
  const { options } = useMeta();
  const [v, setV] = useState(initial);
  const [accepted, setAccepted] = useState(false);
  const [reading, setReading] = useState(false);
  const [preview, setPreview] = useState<{ document: AgreementText; platform: PlatformTerms } | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const show = (next: typeof preview) => {
    setPreview(next);
    requestAnimationFrame(() => top.current?.scrollIntoView());
  };
  const dirty = useDirty(v);
  const set = <K extends keyof Values>(key: K, value: Values[K]) => setV((old) => ({ ...old, [key]: value }));
  const setRow = (i: number, patch: Partial<Row>) => setV((old) => ({ ...old, deliverables: old.deliverables.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));

  const digilocker = useApi<{ account: { verifiedName: string } }>("/digilocker/me");
  const connect = useAction(() => startOAuth("digilocker"), { silent: false });

  const barter = v.compensationType === "BARTER";
  const needsBarter = v.compensationType !== "FIXED";
  const formats = formatsFor(platform).map((f) => ({ value: f.value, label: f.label }));

  const missing =
    (!barter && !(Number(v.agreedAmount) > 0)) ||
    (needsBarter && !v.barterDescription.trim()) ||
    !v.startDate ||
    !v.endDate ||
    v.deliverables.some((r) => !r.format || r.title.trim().length < 2 || !r.dueDate);
  const order = v.startDate && v.endDate && v.endDate <= v.startDate ? "The end date must be after the start date." : null;
  const outside = v.deliverables.some((r) => r.dueDate && (r.dueDate < v.startDate || r.dueDate > v.endDate));

  const terms = () => ({
    compensationType: v.compensationType,
    agreedAmount: barter ? 0 : Number(v.agreedAmount),
    barterDescription: needsBarter ? v.barterDescription.trim() : null,
    paymentSchedule: barter ? "BARTER_ONLY" : v.paymentSchedule,
    usageRights: v.usageRights,
    exclusivityDays: Number(v.exclusivityDays),
    exclusivityCategory: v.exclusivityCategory.trim() || null,
    maxRevisions: Number(v.maxRevisions),
    autoApproveDays: Number(v.autoApproveDays),
    customClauses: v.customClauses.trim() || null,
    startDate: dateInputToIso(v.startDate),
    endDate: dateInputToIso(v.endDate, true),
    deliverables: v.deliverables.map((r) => ({ format: r.format, title: r.title.trim(), quantity: Number(r.quantity), instructions: r.instructions.trim() || null, dueDate: dateInputToIso(r.dueDate, true) })),
    productName: v.productName.trim() || null,
    brandAddress: v.brandAddress.trim() || null,
  });
  // The source is the application or invitation; an agreement being revised carries it as sourceId.
  const ref = source ?? (agreement!.origin === "APPLICATION" ? { applicationId: agreement!.sourceId } : { invitationId: agreement!.sourceId });
  const read = useAction(
    () => api<{ document: AgreementText; platform: PlatformTerms }>("/agreements/drafts/preview", { method: "POST", body: { ...terms(), ...ref } }),
    { silent: true, onSuccess: show },
  );
  const save = useAction(
    () => {
      const body = { ...terms(), acceptedTerms: true, acceptedPlatformTerms: true };
      return agreement
        ? api(`/agreements/${agreement.id}/draft`, { method: "PUT", body: { ...body, expectedVersion: agreement.version } })
        : api("/agreements/drafts", { method: "POST", body: { ...body, ...source } });
    },
    {
      invalidate: ["/agreements", "/chat", "/campaigns"],
      success: "Draft signed and sent to the creator",
      onSuccess: onClose,
      message: (e) => (agreement && e instanceof ApiError && e.status === 409 ? "The agreement changed while you were editing. Close this and reopen it." : undefined),
    },
  );

  const hint = preview
    ? !digilocker.data ? "Connect DigiLocker to sign and send." : !accepted ? "Tick the box above to sign." : null
    : missing ? "Fill the amount, dates and every deliverable." : order ?? (outside ? "Each due date must fall between the start and end dates." : agreement && !dirty ? "Change something to send a new draft." : null);

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={title}
      tone="info"
      footer={
        preview ? (
          <>
            <Button variant="ghost" onClick={() => show(null)}>Back to edit</Button>
            <Button loading={save.isPending} disabled={hint !== null} onClick={() => save.mutate(undefined)}>Sign &amp; send to creator</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>Close</Button>
            <Button loading={read.isPending} disabled={hint !== null} onClick={() => read.mutate(undefined)}>Preview agreement</Button>
          </>
        )
      }
    >
      <div ref={top} />
      {!preview ? (
      <div className="space-y-4">
        {agreement?.changeRequestNote && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            <p className="font-medium">The creator asked for changes</p>
            <p className="mt-1 whitespace-pre-wrap break-words">{agreement.changeRequestNote}</p>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Compensation"
            value={v.compensationType}
            onChange={(e) => setV((old) => ({ ...old, compensationType: e.target.value, paymentSchedule: e.target.value === "BARTER" ? "BARTER_ONLY" : old.paymentSchedule === "BARTER_ONLY" ? "ON_COMPLETION" : old.paymentSchedule }))}
            options={[{ value: "FIXED", label: "Money" }, { value: "BARTER", label: "Barter" }, { value: "HYBRID", label: "Money and barter" }]}
          />
          {!barter && <BudgetField required label="Agreed amount" currency={currency} value={v.agreedAmount} onChange={(x) => set("agreedAmount", x)} />}
          {!barter && <SelectField label="Payment schedule" value={v.paymentSchedule} onChange={(e) => set("paymentSchedule", e.target.value)} options={options("agreementPaymentSchedules").filter((o) => o.value !== "BARTER_ONLY")} />}
          {needsBarter && <TextAreaField required className="sm:col-span-2" label="What the creator receives" rows={2} maxLength={2000} value={v.barterDescription} onChange={(e) => set("barterDescription", e.target.value)} />}
          <DateField required label="Starts" value={v.startDate} onChange={(x) => set("startDate", x)} />
          <DateField required label="Ends" value={v.endDate} min={v.startDate || undefined} onChange={(x) => set("endDate", x)} error={order ?? undefined} />
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold">Deliverables ({humanize(platform)})</legend>
          {v.deliverables.map((r, i) => (
            <div key={i} className="grid gap-3 rounded-lg border border-line p-3 sm:grid-cols-2">
              <SelectField required label="Format" value={r.format} onChange={(e) => setRow(i, { format: e.target.value })} options={r.format && !formats.some((f) => f.value === r.format) ? [...formats, { value: r.format, label: r.format }] : formats} />
              <TextField required label="Title" maxLength={200} value={r.title} onChange={(e) => setRow(i, { title: e.target.value })} />
              <CountField label="How many" unit="item" max={20} value={r.quantity} onChange={(x) => setRow(i, { quantity: x })} />
              <DateField required label="Due" value={r.dueDate} min={v.startDate || undefined} max={v.endDate || undefined} onChange={(x) => setRow(i, { dueDate: x })} />
              <TextAreaField className="sm:col-span-2" label="Instructions (optional)" rows={2} maxLength={2000} value={r.instructions} onChange={(e) => setRow(i, { instructions: e.target.value })} />
              {v.deliverables.length > 1 && (
                <Button variant="ghost" size="sm" className="min-h-10 sm:col-span-2 sm:justify-self-start" onClick={() => set("deliverables", v.deliverables.filter((_, j) => j !== i))}>
                  <Trash2 className="size-4" /> Remove
                </Button>
              )}
            </div>
          ))}
          {v.deliverables.length < 20 && (
            <Button variant="ghost" className="min-h-10 w-full sm:w-auto" onClick={() => set("deliverables", [...v.deliverables, { format: "", title: "", quantity: "1", dueDate: v.endDate, instructions: "" }])}>
              <Plus className="size-4" /> Add a deliverable
            </Button>
          )}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Usage rights" value={v.usageRights} onChange={(e) => set("usageRights", e.target.value)} options={options("agreementUsageRights")} />
          <CountField label="Revisions per deliverable" unit="revision" min={0} max={10} initial={2} value={v.maxRevisions} onChange={(x) => set("maxRevisions", x)} />
          <CountField label="Auto-approve after" unit="day" max={30} initial={5} value={v.autoApproveDays} onChange={(x) => set("autoApproveDays", x)} />
          <CountField label="Exclusivity" unit="day" min={0} max={365} initial={0} value={v.exclusivityDays} onChange={(x) => set("exclusivityDays", x)} />
          {Number(v.exclusivityDays) > 0 && <TextField className="sm:col-span-2" label="Exclusive in (optional)" maxLength={120} value={v.exclusivityCategory} onChange={(e) => set("exclusivityCategory", e.target.value)} />}
          <TextAreaField className="sm:col-span-2" label="Custom clauses (optional)" rows={3} maxLength={5000} value={v.customClauses} onChange={(e) => set("customClauses", e.target.value)} />
        </div>

        <div className="grid gap-4 border-t border-line pt-4">
          <TextField label="Product or service (optional)" maxLength={200} value={v.productName} onChange={(e) => set("productName", e.target.value)} />
          <TextAreaField label="Your registered office address (optional)" rows={2} maxLength={400} value={v.brandAddress} onChange={(e) => set("brandAddress", e.target.value)} />
          {read.isError && <p role="alert" className="text-sm text-accent">{read.error instanceof ApiError ? read.error.message : "Could not load the preview."}</p>}
          {hint && <p className="text-xs text-muted">{hint}</p>}
        </div>
      </div>
      ) : (
        <div className="space-y-4">
          <Paper title={preview.document.title} note="Preview, not sent yet">
            <LegalText body={preview.document.body} />
          </Paper>
          <button type="button" className="min-h-10 cursor-pointer text-sm font-medium underline" onClick={() => setReading((x) => !x)}>
            {reading ? "Hide" : "Read"} your ChooseYourCreator agreement
          </button>
          {reading && (
            <Paper title={preview.platform.title}>
              <LegalText body={preview.platform.body} />
            </Paper>
          )}
          {digilocker.isPending ? null : digilocker.data ? (
            <Badge tone="green"><ShieldCheck className="mr-1 size-3" />DigiLocker: {digilocker.data.account.verifiedName}</Badge>
          ) : (
            <Button className="min-h-10 w-full sm:w-auto" loading={connect.isPending} onClick={() => connect.mutate(undefined)}>Connect DigiLocker to sign</Button>
          )}
          <label className="flex min-h-10 cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--color-pop)]" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
            <span>I sign these terms. I am also signing my own agreement with ChooseYourCreator, which covers this deal.</span>
          </label>
          {hint && <p className="text-xs text-muted">{hint}</p>}
        </div>
      )}
    </Modal>
  );
}
