"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { Button, Card, ChipSelect, ErrorBox, PageHeader, SectionTitle, SelectField, Switch, TextAreaField, TextField } from "@/components/ui";
import { api, ApiError, fieldErrors, newIdempotencyKey } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dateInputToIso } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { useAction } from "@/lib/query";

type Del = { format: string; title: string; quantity: string; instructions: string };
type Quota = { platform: string; creatorsNeeded: string; budgetMin: string; budgetMax: string; deliverables: Del[] };

const newDel = (): Del => ({ format: "", title: "", quantity: "1", instructions: "" });
const num = (s: string) => (s.trim() === "" ? undefined : Number(s));
const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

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
  const [countries, setCountries] = useState("");
  const [languages, setLanguages] = useState("");
  const [strict, setStrict] = useState(false);
  const [verified, setVerified] = useState(true);
  const [deadline, setDeadline] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [quotas, setQuotas] = useState<Quota[]>([{ platform: "INSTAGRAM", creatorsNeeded: "1", budgetMin: "", budgetMax: "", deliverables: [newDel()] }]);
  const [localError, setLocalError] = useState("");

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
        requiredCountries: list(countries),
        requiredLanguages: list(languages),
        strictRequirements: strict,
        requireVerifiedSocial: verified,
        applicationDeadline: deadline ? dateInputToIso(deadline, true) : undefined,
        startDate: dateInputToIso(start),
        endDate: dateInputToIso(end, true),
        platformQuotas: quotas.map((q) => ({
          platform: q.platform,
          creatorsNeeded: Number(q.creatorsNeeded),
          budgetMin: num(q.budgetMin),
          budgetMax: num(q.budgetMax),
          deliverables: q.deliverables.map((d) => ({ format: d.format.trim(), title: d.title.trim(), quantity: Number(d.quantity) || 1, instructions: d.instructions.trim() || undefined })),
        })),
      };
      return api<{ campaign: { id: string } }>("/campaigns", { method: "POST", body, idempotencyKey: key.current });
    },
    {
      invalidate: ["/campaigns"],
      success: "Campaign saved",
      onSuccess: ({ campaign }) => router.push(`/campaigns/${campaign.id}`),
      silent: true,
    },
  );

  const fields = fieldErrors(create.error);
  const upgrade = create.error instanceof ApiError && create.error.code === "PLAN_UPGRADE_REQUIRED";

  function submit(publish: boolean) {
    setLocalError("");
    if (!start || !end) return setLocalError("Choose the campaign start and end dates.");
    if (quotas.some((q) => q.deliverables.some((d) => !d.title.trim() || !d.format.trim()))) return setLocalError("Every deliverable needs a format and a title.");
    key.current = newIdempotencyKey();
    create.mutate(publish);
  }

  const setQuota = (i: number, patch: Partial<Quota>) => setQuotas((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const setDel = (qi: number, di: number, patch: Partial<Del>) => setQuota(qi, { deliverables: quotas[qi]!.deliverables.map((d, j) => (j === di ? { ...d, ...patch } : d)) });
  const usedPlatforms = quotas.map((q) => q.platform);

  return (
    <>
      <PageHeader title="New campaign" subtitle="Describe the work, who you want, and what you'll pay." />
      <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
        <Card className="space-y-4">
          <SectionTitle>Basics</SectionTitle>
          <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} error={fields.title} maxLength={120} />
          <TextAreaField label="Description" rows={5} value={description} onChange={(e) => setDescription(e.target.value)} error={fields.description} maxLength={3000} hint="What you're launching, the tone you want, and anything creators must know." />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Visibility" value={visibility} onChange={(e) => setVisibility(e.target.value)} options={[{ value: "PUBLIC", label: "Public — creators can find and apply" }, { value: "PRIVATE", label: "Private — invite only" }]} hint="Private campaigns may need a higher plan." />
            <SelectField label="Compensation" value={compensationType} onChange={(e) => setCompensationType(e.target.value)} options={options("campaignCompensationTypes")} />
            <TextField label={`Budget per creator, min (${brand?.currency ?? "INR"})`} type="number" min={0} value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} error={fields.budgetMinPerCreator} />
            <TextField label="Budget per creator, max" type="number" min={0} value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} error={fields.budgetMaxPerCreator} />
            <TextField label="Applications close (optional)" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} error={fields.applicationDeadline} />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Starts" type="date" value={start} onChange={(e) => setStart(e.target.value)} error={fields.startDate} />
              <TextField label="Ends" type="date" value={end} onChange={(e) => setEnd(e.target.value)} error={fields.endDate} />
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <SectionTitle actions={usedPlatforms.length < 3 && <Button variant="ghost" size="sm" onClick={() => setQuotas((qs) => [...qs, { platform: options("platforms").find((p) => !usedPlatforms.includes(p.value))?.value ?? "YOUTUBE", creatorsNeeded: "1", budgetMin: "", budgetMax: "", deliverables: [newDel()] }])}><Plus className="size-3.5" /> Platform</Button>}>
            Platforms and deliverables
          </SectionTitle>
          {fields.platformQuotas && <p className="text-xs text-accent">{fields.platformQuotas}</p>}
          {fields.totalCreatorsNeeded && <p className="text-xs text-accent">{fields.totalCreatorsNeeded}</p>}
          {quotas.map((q, qi) => (
            <div key={qi} className="space-y-3 rounded-xl border border-line p-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_8rem_1fr_1fr_auto] sm:items-end">
                <SelectField label="Platform" value={q.platform} onChange={(e) => setQuota(qi, { platform: e.target.value })} options={options("platforms").filter((p) => p.value === q.platform || !usedPlatforms.includes(p.value))} />
                <TextField label="Creators" type="number" min={1} value={q.creatorsNeeded} onChange={(e) => setQuota(qi, { creatorsNeeded: e.target.value })} />
                <TextField label="Budget min (opt.)" type="number" min={0} value={q.budgetMin} onChange={(e) => setQuota(qi, { budgetMin: e.target.value })} />
                <TextField label="Budget max (opt.)" type="number" min={0} value={q.budgetMax} onChange={(e) => setQuota(qi, { budgetMax: e.target.value })} />
                {quotas.length > 1 && <Button variant="subtle" aria-label="Remove platform" onClick={() => setQuotas((qs) => qs.filter((_, j) => j !== qi))}><Trash2 className="size-4" /></Button>}
              </div>
              {q.deliverables.map((d, di) => (
                <div key={di} className="grid gap-3 rounded-lg bg-wash p-3 sm:grid-cols-[1fr_1fr_6rem_auto] sm:items-end">
                  <TextField label="Format" placeholder="Reel, Video, Post…" value={d.format} onChange={(e) => setDel(qi, di, { format: e.target.value })} />
                  <TextField label="Title" value={d.title} onChange={(e) => setDel(qi, di, { title: e.target.value })} />
                  <TextField label="Qty" type="number" min={1} value={d.quantity} onChange={(e) => setDel(qi, di, { quantity: e.target.value })} />
                  {q.deliverables.length > 1 && <Button variant="subtle" aria-label="Remove deliverable" onClick={() => setQuota(qi, { deliverables: q.deliverables.filter((_, j) => j !== di) })}><Trash2 className="size-4" /></Button>}
                  <TextField className="sm:col-span-4" label="Instructions (optional)" value={d.instructions} onChange={(e) => setDel(qi, di, { instructions: e.target.value })} />
                </div>
              ))}
              <Button variant="subtle" size="sm" onClick={() => setQuota(qi, { deliverables: [...q.deliverables, newDel()] })}><Plus className="size-3.5" /> Deliverable</Button>
            </div>
          ))}
        </Card>

        <Card className="space-y-4">
          <SectionTitle>Who can apply</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Min followers" type="number" min={0} value={minFollowers} onChange={(e) => setMinFollowers(e.target.value)} error={fields.minFollowers} />
            <TextField label="Max followers" type="number" min={0} value={maxFollowers} onChange={(e) => setMaxFollowers(e.target.value)} />
            <TextField label="Min average views" type="number" min={0} value={minAvgViews} onChange={(e) => setMinAvgViews(e.target.value)} />
            <TextField label="Min engagement rate (%)" type="number" min={0} max={100} step="0.1" value={minEngagement} onChange={(e) => setMinEngagement(e.target.value)} />
            <TextField label="Countries (comma separated)" value={countries} onChange={(e) => setCountries(e.target.value)} />
            <TextField label="Languages (comma separated)" value={languages} onChange={(e) => setLanguages(e.target.value)} />
          </div>
          <ChipSelect label="Niches" options={options("niches")} value={niches} onChange={setNiches} max={10} />
          <Switch label="Only creators who meet every requirement can apply" checked={strict} onChange={setStrict} />
          <Switch label="Require a verified social account" checked={verified} onChange={setVerified} />
        </Card>

        {(localError || create.error) && (
          <div className="space-y-2">
            <ErrorBox error={localError ? new Error(localError) : create.error} />
            {upgrade && <Link href="/billing" className="text-sm font-medium underline">See plans</Link>}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" loading={create.isPending} onClick={() => submit(false)}>Save as draft</Button>
          <Button loading={create.isPending} onClick={() => submit(true)}>Publish now</Button>
        </div>
      </form>
    </>
  );
}
