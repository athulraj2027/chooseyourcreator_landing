"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Plus, Trash2, TriangleAlert } from "lucide-react";
import { useCampaignLimit } from "@/components/app/NewCampaignButton";
import { useLeaveGuard } from "@/lib/leaveGuard";
import { FormatPicker, allFormats } from "@/components/app/FormatPicker";
import { RoleGate } from "@/components/app/AppShell";
import { BudgetField, Button, Card, ChipSelect, CountField, DateField, FieldError, Modal, PageHeader, SectionTitle, SelectField, Switch, TextAreaField, TextField } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { api, ApiError, fieldErrors, newIdempotencyKey } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDaysIso, cn, dateInputToIso } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { useAction } from "@/lib/query";
import { focusFirstInvalid } from "@/lib/validate";

/** `formats` maps each ticked deliverable format to how many of it the creator delivers. */
type Quota = { platform: string; creatorsNeeded: string; budgetMin: string; budgetMax: string; formats: Record<string, number>; instructions: string };

const newQuota = (platform: string): Quota => ({ platform, creatorsNeeded: "1", budgetMin: "", budgetMax: "", formats: allFormats(platform), instructions: "" });
/** How long a new campaign runs unless the brand edits it. */
const DEFAULT_DAYS = 30;
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const STEPS = [
  { title: "Basics", hint: "What it is, budget and dates" },
  { title: "Platforms", hint: "Where creators post and what they deliver" },
  { title: "Who can apply", hint: "Requirements for creators" },
] as const;
/** Which step a field belongs to, so errors can send the user back to the right page. */
const stepOf = (key: string) => (/^(platformQuotas|totalCreatorsNeeded)/.test(key) ? 1 : /^(minFollowers|maxFollowers|minAvgViews|minEngagementRate|requiredNiches)/.test(key) ? 2 : 0);
const num = (s: string) => (s.trim() === "" ? undefined : Number(s));
/** Everyone is in India and speaks Malayalam for now, so campaigns are created with these and the form does not ask. */
const DEFAULT_COUNTRIES = ["India"];
const DEFAULT_LANGUAGES = ["Malayalam"];

export default function NewCampaignPage() {
  return (
    <RoleGate role="BRAND">
      <Form />
    </RoleGate>
  );
}

function Form() {
  const router = useRouter();
  const { brand } = useAuth();
  const { options } = useMeta();
  const key = useRef(newIdempotencyKey());

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState("PUBLIC");
  const [compensationType, setCompensationType] = useState("RANGE");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [minFollowers, setMinFollowers] = useState("");
  const [maxFollowers, setMaxFollowers] = useState("");
  const [minAvgViews, setMinAvgViews] = useState("");
  const [minEngagement, setMinEngagement] = useState("");
  const [niches, setNiches] = useState<string[]>([]);
  const [strict, setStrict] = useState(true);
  const [deadline, setDeadline] = useState("");
  // Neither date is asked for. The API requires both, so a campaign starts when it is created and runs DEFAULT_DAYS; the end date can be changed when editing.
  const start = todayIso();
  const end = addDaysIso(start, DEFAULT_DAYS);
  const [quotas, setQuotas] = useState<Quota[]>([newQuota("INSTAGRAM")]);
  const [step, setStep] = useState(0);
  const limit = useCampaignLimit();
  const [problems, setProblems] = useState<Record<string, string>>({});
  const toast = useToast();

  // Anything typed or changed counts: leaving then asks first, so a slip of the back button doesn't lose the form.
  const dirty = !!(title.trim() || description.trim() || budgetMin || budgetMax || minFollowers || maxFollowers || minAvgViews || minEngagement || deadline || niches.length || step > 0 || quotas.length > 1 || quotas.some((q) => q.budgetMin || q.budgetMax || q.instructions.trim()));
  const guard = useLeaveGuard(dirty);

  const create = useAction(
    (publish: boolean) => {
      const body = {
        title: title.trim(),
        description: description.trim(),
        visibility,
        publish,
        compensationType,
        totalCreatorsNeeded: quotas.reduce((n, q) => n + (Number(q.creatorsNeeded) || 0), 0),
        budgetMinPerCreator: Number(budgetMin || 0),
        budgetMaxPerCreator: Number(budgetMax || budgetMin || 0),
        currency: brand?.currency ?? "INR",
        minFollowers: num(minFollowers),
        maxFollowers: num(maxFollowers),
        minAvgViews: num(minAvgViews),
        minEngagementRate: num(minEngagement),
        requiredNiches: niches,
        requiredCountries: DEFAULT_COUNTRIES,
        requiredLanguages: DEFAULT_LANGUAGES,
        strictRequirements: strict,
        requireVerifiedSocial: true, // every creator on the platform is verified
        applicationDeadline: deadline ? dateInputToIso(deadline, true) : undefined,
        startDate: new Date().toISOString(),
        endDate: dateInputToIso(end, true),
        platformQuotas: quotas.map((q) => ({
          platform: q.platform,
          creatorsNeeded: Number(q.creatorsNeeded),
          budgetMin: num(q.budgetMin),
          budgetMax: num(q.budgetMax),
          deliverables: Object.entries(q.formats).map(([format, quantity]) => ({ format, title: format, quantity, instructions: q.instructions.trim() || undefined })),
        })),
      };
      return api<{ campaign: { id: string } }>("/campaigns", { method: "POST", body, idempotencyKey: key.current });
    },
    {
      invalidate: ["/campaigns"],
      success: "Campaign saved",
      onSuccess: ({ campaign }) => { guard.allowLeave(); router.push(visibility === "PRIVATE" ? `/campaigns/${campaign.id}/creators` : `/campaigns/${campaign.id}`); },
    },
  );

  // Our own checks first (plain wording), then whatever the server still rejected, also in plain wording.
  const fields = { ...fieldErrors(create.error), ...problems };
  const clear = (...keys: string[]) => problems && keys.some((k) => k in problems) && setProblems((p) => Object.fromEntries(Object.entries(p).filter(([k]) => !keys.includes(k))));
  const upgrade = create.error instanceof ApiError && create.error.code === "PLAN_UPGRADE_REQUIRED";

  /** Whether every required field on a page is filled; the buttons stay disabled until it is. */
  const stepComplete = (i: number) =>
    i === 0
      ? !!title.trim() && !!description.trim() && budgetMin.trim() !== ""
      : i === 1
        ? quotas.length > 0 && quotas.every((q) => q.creatorsNeeded.trim() !== "" && Object.keys(q.formats).length > 0)
        : true;
  const allComplete = STEPS.every((_, i) => stepComplete(i));

  function check(only?: number): Record<string, string> {
    const e: Record<string, string> = {};
    const n = (v: string) => (v.trim() === "" ? undefined : Number(v));
    if (title.trim().length < 3) e.title = "Give your campaign a title (at least 3 characters).";
    if (description.trim().length < 10) e.description = "Describe the campaign in at least 10 characters.";
    if (budgetMin.trim() === "" || !(Number(budgetMin) >= 0)) e.budgetMinPerCreator = "Enter the minimum budget per creator.";
    if (n(budgetMax) !== undefined && Number(budgetMax) < Number(budgetMin || 0)) e.budgetMaxPerCreator = "Maximum budget can't be lower than the minimum.";
    if (deadline && end && deadline > end) e.applicationDeadline = `Applications must close within ${DEFAULT_DAYS} days from today.`;
    const [lo, hi] = [n(minFollowers), n(maxFollowers)];
    if (lo !== undefined && hi !== undefined && lo > hi) e.minFollowers = "Minimum followers can't be higher than the maximum.";
    if (n(minEngagement) !== undefined && (Number(minEngagement) < 0 || Number(minEngagement) > 100)) e.minEngagementRate = "Engagement rate must be between 0 and 100.";
    quotas.forEach((q, i) => {
      const name = options("platforms").find((p) => p.value === q.platform)?.label ?? q.platform;
      if (!(Number(q.creatorsNeeded) >= 1)) e[`platformQuotas.${i}.creatorsNeeded`] = "At least 1.";
      if (Object.keys(q.formats).length === 0) e[`platformQuotas.${i}.deliverables`] = `Tick at least one deliverable for ${name}.`;
      if (n(q.budgetMin) !== undefined && n(q.budgetMax) !== undefined && Number(q.budgetMin) > Number(q.budgetMax)) e[`platformQuotas.${i}.budgetMin`] = "Minimum is higher than the maximum.";
    });
    return only === undefined ? e : Object.fromEntries(Object.entries(e).filter(([k]) => stepOf(k) === only));
  }

  function fail(found: Record<string, string>) {
    setProblems(found);
    const keys = Object.keys(found);
    toast.error(keys.length === 1 ? "Please fix the highlighted field." : `Please fix the ${keys.length} highlighted fields.`);
    // Go to the first page that has a problem, then focus it.
    setStep(Math.min(...keys.map(stepOf)));
    focusFirstInvalid();
  }

  function next() {
    const found = check(step);
    if (Object.keys(found).length) return fail(found);
    setProblems({});
    setStep((x) => x + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // A rejection from the server may be about a page the user is not on.
  useEffect(() => {
    const keys = Object.keys(fieldErrors(create.error));
    if (keys.length) setStep(Math.min(...keys.map(stepOf)));
  }, [create.error]);

  function submit(publish: boolean) {
    const found = check();
    if (Object.keys(found).length) return fail(found);
    setProblems({});
    key.current = newIdempotencyKey();
    create.mutate(publish);
  }

  const setQuota = (i: number, patch: Partial<Quota>) => setQuotas((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const usedPlatforms = quotas.map((q) => q.platform);

  return (
    <>
      <PageHeader title="New campaign" subtitle="Describe the work, who you want, and what you'll pay." />
      {limit.reached && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm sm:flex-row sm:items-center">
          <TriangleAlert className="size-5 shrink-0 text-amber-600" />
          <p className="flex-1"><span className="font-medium">Campaign limit reached.</span> {limit.message} You can still save a draft.</p>
          <Link href="/billing" className="font-medium underline">See plans</Link>
        </div>
      )}
      <p className="mb-3 flex items-center gap-1.5 text-xs text-muted"><span className="inline-block size-1.5 rounded-full bg-accent" aria-hidden="true" /> A red dot marks a required field. Fields without one are optional.</p>
      <ol className="mb-6 flex items-center gap-2" aria-label="Progress">
        {STEPS.map((st, i) => (
          <li key={st.title} className={cn("flex items-center gap-2", i < STEPS.length - 1 && "flex-1")}>
            <button
              type="button"
              disabled={i >= step}
              onClick={() => setStep(i)}
              aria-current={i === step ? "step" : undefined}
              aria-label={`Step ${i + 1}: ${st.title}`}
              className={cn("flex min-h-10 shrink-0 items-center gap-2 rounded-full pr-3 text-sm font-medium disabled:cursor-default", i < step && "cursor-pointer hover:bg-wash", i > step && "text-muted")}
            >
              <span className={cn("grid size-8 place-items-center rounded-full border text-xs font-semibold", i < step ? "border-ink bg-ink text-on-ink" : i === step ? "border-ink" : "border-line")}>
                {i < step ? <Check className="size-4" /> : i + 1}
              </span>
              <span className={cn(i !== step && "hidden sm:inline")}>{st.title}</span>
            </button>
            {i < STEPS.length - 1 && <span className={cn("h-px flex-1", i < step ? "bg-ink" : "bg-line")} aria-hidden="true" />}
          </li>
        ))}
      </ol>
      <p className="mb-4 text-sm text-muted">Step {step + 1} of {STEPS.length} · {STEPS[step]!.hint}</p>
      <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
        {step === 0 && (
        <Card className="space-y-4">
          <SectionTitle>Basics</SectionTitle>
          <TextField required label="Title" value={title} onChange={(e) => { setTitle(e.target.value); clear("title"); }} error={fields.title} maxLength={120} />
          <TextAreaField required label="Description" rows={5} value={description} onChange={(e) => { setDescription(e.target.value); clear("description"); }} error={fields.description} maxLength={3000} hint="What you're launching, the tone you want, and anything creators must know." />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField required label="Visibility" value={visibility} onChange={(e) => setVisibility(e.target.value)} options={[{ value: "PUBLIC", label: "Public", description: "Creators can find and apply" }, { value: "PRIVATE", label: "Private", description: "Invite only" }]} hint="Private campaigns may need a higher plan." />
            <SelectField required label="Compensation" value={compensationType} onChange={(e) => setCompensationType(e.target.value)} options={options("campaignCompensationTypes")} />
            <BudgetField required label="Budget per creator, min" currency={brand?.currency ?? "INR"} max={budgetMax ? Number(budgetMax) : undefined} value={budgetMin} onChange={(v) => { setBudgetMin(v); clear("budgetMinPerCreator"); }} error={fields.budgetMinPerCreator} />
            <BudgetField label="Budget per creator, max (optional)" optional currency={brand?.currency ?? "INR"} min={budgetMin ? Number(budgetMin) : undefined} value={budgetMax} onChange={(v) => { setBudgetMax(v); clear("budgetMaxPerCreator"); }} error={fields.budgetMaxPerCreator} />
            <DateField label="Applications close (optional)" clearable min={todayIso()} max={end || undefined} value={deadline} onChange={(v) => { setDeadline(v); clear("applicationDeadline"); }} error={fields.applicationDeadline} hint={`The campaign starts when you create it and runs ${DEFAULT_DAYS} days. You can change the end date later by editing it.`} />
          </div>
        </Card>
        )}

        {step === 1 && (
        <Card className="space-y-4">
          <SectionTitle actions={usedPlatforms.length < 3 && <Button variant="ghost" size="sm" onClick={() => setQuotas((qs) => [...qs, newQuota(options("platforms").find((p) => !usedPlatforms.includes(p.value))?.value ?? "YOUTUBE")])}><Plus className="size-3.5" /> Platform</Button>}>
            Platforms and deliverables
          </SectionTitle>
          <p className="-mt-2 text-sm text-muted">Pick the platform creators will post on, how many creators you need there, and what each one delivers.</p>
          {fields.platformQuotas && <FieldError message={fields.platformQuotas} />}
          {fields.totalCreatorsNeeded && <FieldError message={fields.totalCreatorsNeeded} />}
          {quotas.map((q, qi) => (
            <div key={qi} className="space-y-4 rounded-xl border border-line p-4">
              {quotas.length > 1 && (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">{options("platforms").find((p) => p.value === q.platform)?.label ?? q.platform}</p>
                  <button
                    type="button"
                    onClick={() => setQuotas((qs) => qs.filter((_, j) => j !== qi))}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-medium transition-colors hover:bg-wash"
                  >
                    <Trash2 className="size-4" /> Remove this platform
                  </button>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-[1fr_8rem_1fr_1fr] sm:items-end">
                <SelectField required label="Platform" value={q.platform} onChange={(e) => { setQuota(qi, { platform: e.target.value, formats: allFormats(e.target.value) }); clear(`platformQuotas.${qi}.deliverables`); }} options={options("platforms").filter((p) => p.value === q.platform || !usedPlatforms.includes(p.value))} />
                <CountField required label="Creators" unit="creator" min={1} max={500} initial={1} value={q.creatorsNeeded} onChange={(v) => { setQuota(qi, { creatorsNeeded: v }); clear(`platformQuotas.${qi}.creatorsNeeded`); }} error={fields[`platformQuotas.${qi}.creatorsNeeded`]} />
                <BudgetField label="Budget min (optional)" optional currency={brand?.currency ?? "INR"} max={q.budgetMax ? Number(q.budgetMax) : undefined} value={q.budgetMin} onChange={(v) => { setQuota(qi, { budgetMin: v }); clear(`platformQuotas.${qi}.budgetMin`); }} error={fields[`platformQuotas.${qi}.budgetMin`]} />
                <BudgetField label="Budget max (optional)" optional currency={brand?.currency ?? "INR"} min={q.budgetMin ? Number(q.budgetMin) : undefined} value={q.budgetMax} onChange={(v) => setQuota(qi, { budgetMax: v })} />
              </div>
              <FormatPicker platform={q.platform} value={q.formats} onChange={(formats) => { setQuota(qi, { formats }); clear(`platformQuotas.${qi}.deliverables`); }} error={fields[`platformQuotas.${qi}.deliverables`]} />
              <TextField label="Instructions for these deliverables (optional)" value={q.instructions} onChange={(e) => setQuota(qi, { instructions: e.target.value })} maxLength={1000} />
            </div>
          ))}
        </Card>
        )}

        {step === 2 && (
        <Card className="space-y-4">
          <SectionTitle>Who can apply</SectionTitle>
          <p className="-mt-2 text-sm text-muted">Everything here is optional. Leave a field empty for no limit.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Min followers (optional)" type="number" inputMode="numeric" min={0} value={minFollowers} onChange={(e) => { setMinFollowers(e.target.value); clear("minFollowers"); }} onBlur={() => { if (minFollowers.trim() && maxFollowers.trim() && Number(minFollowers) > Number(maxFollowers)) setMaxFollowers(minFollowers); }} error={fields.minFollowers} />
            <TextField label="Max followers (optional)" type="number" inputMode="numeric" min={0} value={maxFollowers} onChange={(e) => { setMaxFollowers(e.target.value); clear("minFollowers"); }} onBlur={() => { if (minFollowers.trim() && maxFollowers.trim() && Number(maxFollowers) < Number(minFollowers)) setMinFollowers(maxFollowers); }} error={fields.maxFollowers} />
            <TextField label="Min avg. views (optional)" type="number" inputMode="numeric" min={0} value={minAvgViews} onChange={(e) => setMinAvgViews(e.target.value)} error={fields.minAvgViews} />
            <TextField label="Min engagement % (optional)" type="number" inputMode="decimal" min={0} max={100} step="0.1" value={minEngagement} onChange={(e) => { setMinEngagement(e.target.value); clear("minEngagementRate"); }} error={fields.minEngagementRate} />
          </div>
          <ChipSelect label="Niches (optional)" options={options("niches")} value={niches} onChange={setNiches} max={10} />
          <Switch label="Only creators who meet every requirement can apply" checked={strict} onChange={setStrict} />
        </Card>
        )}

        {upgrade && (
          <p className="text-sm">
            Your plan doesn't allow this. <Link href="/billing" className="font-medium underline">See plans</Link>
          </p>
        )}
        {!(step === STEPS.length - 1 ? allComplete : stepComplete(step)) && <p className="text-xs text-muted sm:text-right">Fill in all the required fields to continue.</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {step > 0 && (
              <Button variant="ghost" className="w-full sm:w-auto" onClick={() => { setStep((x) => x - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                <ArrowLeft className="size-4" /> Back
              </Button>
            )}
          </div>
          {step < STEPS.length - 1 ? (
            <Button className="w-full sm:w-auto" disabled={!stepComplete(step)} onClick={next}>
              Next: {STEPS[step + 1]!.title} <ArrowRight className="size-4" />
            </Button>
          ) : (
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button variant="ghost" loading={create.isPending} disabled={!allComplete} onClick={() => submit(false)}>Save as draft</Button>
              <Button loading={create.isPending} disabled={!allComplete} onClick={() => submit(true)}>Publish now</Button>
            </div>
          )}
        </div>
      </form>
      <Modal
        open={guard.pending}
        onClose={guard.stay}
        tone="warning"
        title="Leave without saving?"
        footer={<><Button variant="ghost" onClick={guard.leave}>Leave</Button><Button onClick={guard.stay}>Keep editing</Button></>}
      >
        <p className="text-sm text-muted">Your campaign isn't saved yet. If you leave now, everything you've filled in will be lost.</p>
      </Modal>
    </>
  );
}
