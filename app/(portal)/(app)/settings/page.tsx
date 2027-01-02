"use client";

import { useDirty } from "@/lib/useDirty";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Camera, CheckCircle2, Clapperboard, Globe, KeyRound, Languages, Mail, MapPin, MonitorSmartphone, Pencil, Plus, ShieldCheck, Trash2, UserRound, Wallet } from "lucide-react";
import { Avatar, Badge, Button, ConfirmButton, Card, ChipSelect, ConfirmModal, Empty, Modal, PageHeader, QueryState, SectionTitle, SelectField, StatusBadge, Switch, Tabs, TextAreaField, TextField } from "@/components/ui";
import { api, fieldErrors, replaceSession } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/Toast";
import { compact, formatDate, formatDateTime, humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { startOAuth } from "@/lib/oauth";
import { useAction, useApi } from "@/lib/query";
import { useTab } from "@/lib/tabs";
import { uploadFile } from "@/lib/upload";
import type { Address } from "@/lib/types";

type Tab = "profile" | "digilocker" | "addresses" | "verify" | "security";
const TITLES: Record<Tab, string> = { profile: "Profile", digilocker: "DigiLocker", addresses: "Addresses", verify: "Verification", security: "Security" };
const csv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export default function SettingsPage() {
  const { role } = useAuth();
  const creator = role === "CREATOR";
  const ids: Tab[] = creator ? ["profile", "digilocker", "addresses", "verify", "security"] : ["profile", "digilocker", "verify", "security"];
  const urlTab = useTab<Tab>(ids, "profile");
  // Creators switch sections from the sidebar (?tab=); brands have no nested sidebar items, so they get in-page tabs.
  const [brandTab, setBrandTab] = useState<Tab>(urlTab);
  const tab = creator ? urlTab : brandTab;
  return (
    <>
      <PageHeader title={creator ? TITLES[tab] : "Settings"} />
      {!creator && <Tabs<Tab> tabs={ids.map((id) => ({ id, label: TITLES[id] }))} value={tab} onChange={setBrandTab} />}
      {tab === "profile" && (creator ? <CreatorProfileForm /> : <BrandProfileForm />)}
      {tab === "digilocker" && <DigiLocker />}
      {tab === "addresses" && <Addresses />}
      {tab === "verify" && <Verify />}
      {tab === "security" && <Security />}
    </>
  );
}

// ---- profile ------------------------------------------------------------------------------

function ImagePicker({ name, src, purpose, onUploaded }: { name: string; src: string | null; purpose: "AVATAR" | "BRAND_LOGO"; onUploaded: (uploadId: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-4">
      <Avatar name={name} src={preview ?? src} size={72} />
      <div>
        <label className="btn-ghost cursor-pointer">
          <Camera className="size-4" />{busy ? "Uploading…" : "Change picture"}
          <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true); setErr(null);
            try { const up = await uploadFile(file, purpose); setPreview(URL.createObjectURL(file)); onUploaded(up.id); } catch (x) { setErr(x); } finally { setBusy(false); }
          }} />
        </label>
        {Boolean(err) && <p className="mt-1 text-xs text-accent">{(err as Error).message}</p>}
      </div>
    </div>
  );
}

/** One labelled value in a read-only details list; empty values show a dash. */
function Detail({ icon, label, children }: { icon: React.ReactNode; label: string; children?: React.ReactNode }) {
  const empty = children === undefined || children === null || children === "" || children === false;
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-muted ring-1 ring-line [&>svg]:size-4">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-muted">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-medium">{empty ? <span className="font-normal text-muted">Not added</span> : children}</dd>
      </div>
    </div>
  );
}

function Chips({ values, options }: { values: string[]; options: { value: string; label: string }[] }) {
  if (!values.length) return <p className="text-sm text-muted">Not added</p>;
  return <div className="flex flex-wrap gap-1.5">{values.map((x) => <Badge key={x} tone="gray">{options.find((o) => o.value === x)?.label ?? humanize(x)}</Badge>)}</div>;
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
      {children}
    </section>
  );
}

/** Full-width profile card: banner, overlapping avatar, name and Edit button, then the body. */
function ProfileCard({ name, handle, src, tags, onEdit, main, side }: { name: string; handle: string | null | undefined; src: string | null; tags?: React.ReactNode; onEdit: () => void; main: React.ReactNode; side: React.ReactNode }) {
  return (
    <Card className="overflow-hidden !p-0">
      <div className="h-24 bg-gradient-to-r from-pop-soft via-wash to-pop-soft sm:h-32" />
      <div className="px-4 pb-6 sm:px-8">
        <div className="-mt-10 flex flex-wrap items-end gap-x-4 gap-y-3 sm:-mt-12">
          <Avatar name={name} src={src} size={88} className="shrink-0 ring-4 ring-surface" />
          <div className="min-w-0 flex-1 basis-48 pb-1">
            <h2 className="h-display truncate text-xl font-semibold sm:text-2xl">{name}</h2>
            {handle && <p className="truncate text-sm text-muted">@{handle}</p>}
          </div>
          <Button variant="ghost" className="w-full sm:w-auto" onClick={onEdit}><Pencil className="size-4" />Edit profile</Button>
        </div>
        {tags && <div className="mt-4 flex flex-wrap gap-1.5">{tags}</div>}
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">{main}</div>
          <dl className="h-fit space-y-4 rounded-xl bg-wash p-4 sm:p-5">{side}</dl>
        </div>
      </div>
    </Card>
  );
}

function CreatorProfileForm() {
  const { creator, user } = useAuth();
  const { options } = useMeta();
  const [editing, setEditing] = useState(false);
  const p = creator!;
  return (
    <>
      <ProfileCard
        name={p.displayName}
        handle={p.handle}
        src={p.avatarUrl}
        onEdit={() => setEditing(true)}
        tags={<><Badge tone={p.isAvailable ? "green" : "gray"}>{p.isAvailable ? "Available for new work" : "Not taking new work"}</Badge><Badge tone={p.openToOffers ? "blue" : "gray"}>{p.openToOffers ? "Open to offers" : "Not open to offers"}</Badge></>}
        main={<>
          <Block title="Bio">{p.bio ? <p className="whitespace-pre-line text-sm leading-relaxed">{p.bio}</p> : <p className="text-sm text-muted">Not added</p>}</Block>
          <Block title="Niches"><Chips values={p.niches} options={options("niches")} /></Block>
          <Block title="Platforms"><Chips values={p.platforms} options={options("platforms")} /></Block>
        </>}
        side={<>
          <Detail icon={<Mail />} label="Email">{p.email ?? user?.email}</Detail>
          <Detail icon={<MapPin />} label="Location">{[p.city, p.country].filter(Boolean).join(", ")}</Detail>
          <Detail icon={<Languages />} label="Languages">{p.languages.join(", ")}</Detail>
          <Detail icon={<Clapperboard />} label="Content formats">{p.formats.join(", ")}</Detail>
          <Detail icon={<Wallet />} label="Starting rate">{p.startingRate != null && `${p.currency} ${p.startingRate.toLocaleString()}`}</Detail>
        </>}
      />
      {editing && <CreatorProfileModal onClose={() => setEditing(false)} />}
    </>
  );
}

function CreatorProfileModal({ onClose }: { onClose: () => void }) {
  const { creator, reload } = useAuth();
  const { options } = useMeta();
  const p = creator!;
  const [v, setV] = useState({ displayName: p.displayName, handle: p.handle ?? "", bio: p.bio ?? "", country: p.country ?? "", city: p.city ?? "", languages: p.languages.join(", "), formats: p.formats.join(", "), startingRate: p.startingRate?.toString() ?? "", openToOffers: p.openToOffers, isAvailable: p.isAvailable });
  const [niches, setNiches] = useState(p.niches);
  const [platforms, setPlatforms] = useState<string[]>(p.platforms);
  const [avatarUploadId, setAvatarUploadId] = useState<string>();
  const dirty = useDirty({ v, niches, platforms, avatarUploadId });
  const save = useAction(
    () => api("/creators/me", { method: "PATCH", body: { displayName: v.displayName.trim(), handle: v.handle.trim().toLowerCase() || undefined, bio: v.bio.trim() || null, country: v.country.trim() || null, city: v.city.trim() || null, languages: csv(v.languages), formats: csv(v.formats), startingRate: v.startingRate === "" ? null : Number(v.startingRate), niches, platforms, openToOffers: v.openToOffers, isAvailable: v.isAvailable, avatarUploadId } }),
    { success: "Profile saved", onSuccess: () => { void reload(); onClose(); } },
  );
  const f = fieldErrors(save.error);
  const set = (k: keyof typeof v, val: string | boolean) => setV((s) => ({ ...s, [k]: val }));
  return (
    <Modal open onClose={onClose} xl title="Edit profile" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!dirty || !v.displayName.trim()} onClick={() => save.mutate(undefined)}>Save changes</Button></>}>
      <div className="space-y-4">
        <ImagePicker name={p.displayName} src={p.avatarUrl} purpose="AVATAR" onUploaded={setAvatarUploadId} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Display name" value={v.displayName} onChange={(e) => set("displayName", e.target.value)} error={f.displayName} />
          <TextField label="Handle" value={v.handle} onChange={(e) => set("handle", e.target.value)} error={f.handle} />
          <TextField label="Country" value={v.country} onChange={(e) => set("country", e.target.value)} />
          <TextField label="City" value={v.city} onChange={(e) => set("city", e.target.value)} />
          <TextField label="Languages" value={v.languages} onChange={(e) => set("languages", e.target.value)} hint="Comma separated" />
          <TextField label="Content formats" value={v.formats} onChange={(e) => set("formats", e.target.value)} hint="Reels, Shorts, Long-form…" />
          <TextField label={`Starting rate (${p.currency})`} type="number" min={0} value={v.startingRate} onChange={(e) => set("startingRate", e.target.value)} error={f.startingRate} />
        </div>
        <TextAreaField label="Bio" rows={4} maxLength={500} value={v.bio} onChange={(e) => set("bio", e.target.value)} error={f.bio} />
        <ChipSelect label="Niches (up to 5)" options={options("niches")} value={niches} onChange={setNiches} max={5} error={f.niches} />
        <ChipSelect label="Platforms" options={options("platforms")} value={platforms} onChange={setPlatforms} error={f.platforms} />
        <Switch label="Open to offers from brands" checked={v.openToOffers} onChange={(x) => set("openToOffers", x)} />
        <Switch label="Currently available for new work" checked={v.isAvailable} onChange={(x) => set("isAvailable", x)} />
      </div>
    </Modal>
  );
}

function BrandProfileForm() {
  const { brand, user } = useAuth();
  const { options } = useMeta();
  const [editing, setEditing] = useState(false);
  const p = brand!;
  const label = (name: string, v: string | null | undefined) => (v ? options(name).find((o) => o.value === v)?.label ?? humanize(v) : "");
  return (
    <>
      <ProfileCard
        name={p.companyName}
        handle={p.handle}
        src={p.logoUrl}
        onEdit={() => setEditing(true)}
        tags={<>{p.industry && <Badge tone="blue">{label("niches", p.industry)}</Badge>}<Badge tone="gray">{label("brandAccountTypes", p.accountType)}</Badge></>}
        main={<>
          <Block title="About">{p.description ? <p className="whitespace-pre-line text-sm leading-relaxed">{p.description}</p> : <p className="text-sm text-muted">Not added</p>}</Block>
          <Block title="Creator niches you look for"><Chips values={p.targetNiches} options={options("niches")} /></Block>
          <Block title="Platforms"><Chips values={p.targetPlatforms} options={options("platforms")} /></Block>
        </>}
        side={<>
          <Detail icon={<Mail />} label="Email">{user?.email}</Detail>
          <Detail icon={<Globe />} label="Website">{p.websiteUrl && <a href={p.websiteUrl} target="_blank" rel="noreferrer" className="underline">{p.websiteUrl}</a>}</Detail>
          <Detail icon={<UserRound />} label="Your role">{p.contactRole}</Detail>
          <Detail icon={<MapPin />} label="Target countries">{p.targetCountries.join(", ")}</Detail>
          <Detail icon={<Languages />} label="Target languages">{p.targetLanguages.join(", ")}</Detail>
        </>}
      />
      {editing && <BrandProfileModal onClose={() => setEditing(false)} />}
    </>
  );
}

function BrandProfileModal({ onClose }: { onClose: () => void }) {
  const { brand, reload } = useAuth();
  const { options } = useMeta();
  const p = brand!;
  const [v, setV] = useState({ companyName: p.companyName, handle: p.handle ?? "", websiteUrl: p.websiteUrl ?? "", description: p.description ?? "", industry: p.industry ?? "", accountType: p.accountType, contactRole: p.contactRole ?? "", countries: p.targetCountries.join(", "), languages: p.targetLanguages.join(", ") });
  const [niches, setNiches] = useState(p.targetNiches);
  const [platforms, setPlatforms] = useState<string[]>(p.targetPlatforms);
  const [logoUploadId, setLogoUploadId] = useState<string>();
  const dirty = useDirty({ v, niches, platforms, logoUploadId });
  const save = useAction(
    () => api("/brands/me", { method: "PATCH", body: { companyName: v.companyName.trim(), handle: v.handle.trim().toLowerCase() || undefined, websiteUrl: v.websiteUrl.trim() || null, description: v.description.trim() || null, industry: v.industry || null, accountType: v.accountType, contactRole: v.contactRole.trim() || null, targetNiches: niches.length ? niches : undefined, targetPlatforms: platforms.length ? platforms : undefined, targetCountries: csv(v.countries), targetLanguages: csv(v.languages), logoUploadId } }),
    { success: "Profile saved", onSuccess: () => { void reload(); onClose(); } },
  );
  const f = fieldErrors(save.error);
  const set = (k: keyof typeof v, val: string) => setV((s) => ({ ...s, [k]: val }));
  return (
    <Modal open onClose={onClose} xl title="Edit profile" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!dirty || !v.companyName.trim()} onClick={() => save.mutate(undefined)}>Save changes</Button></>}>
      <div className="space-y-4">
        <ImagePicker name={p.companyName} src={p.logoUrl} purpose="BRAND_LOGO" onUploaded={setLogoUploadId} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Company name" value={v.companyName} onChange={(e) => set("companyName", e.target.value)} error={f.companyName} />
          <TextField label="Handle" value={v.handle} onChange={(e) => set("handle", e.target.value)} error={f.handle} />
          <TextField label="Website" type="url" value={v.websiteUrl} onChange={(e) => set("websiteUrl", e.target.value)} error={f.websiteUrl} />
          <SelectField label="Industry" value={v.industry} placeholder="Select…" options={options("niches")} onChange={(e) => set("industry", e.target.value)} />
          <SelectField label="Account type" value={v.accountType} options={options("brandAccountTypes")} onChange={(e) => set("accountType", e.target.value)} />
          <TextField label="Your role" value={v.contactRole} onChange={(e) => set("contactRole", e.target.value)} />
          <TextField label="Target countries" value={v.countries} onChange={(e) => set("countries", e.target.value)} hint="Comma separated" />
          <TextField label="Target languages" value={v.languages} onChange={(e) => set("languages", e.target.value)} hint="Comma separated" />
        </div>
        <TextAreaField label="About" rows={4} maxLength={1000} value={v.description} onChange={(e) => set("description", e.target.value)} error={f.description} />
        <ChipSelect label="Creator niches you look for" options={options("niches")} value={niches} onChange={setNiches} max={10} />
        <ChipSelect label="Platforms" options={options("platforms")} value={platforms} onChange={setPlatforms} />
      </div>
    </Modal>
  );
}

/** A full-width settings section: icon chip, title and short description on the left, an optional action on the right. */
function Panel({ icon, title, text, action, tone, className, children }: { icon: React.ReactNode; title: string; text?: string; action?: React.ReactNode; tone?: "danger"; className?: string; children?: React.ReactNode }) {
  return (
    <Card className={`w-full !p-0 ${tone === "danger" ? "!border-accent/30" : ""} ${className ?? ""}`}>
      <div className="flex flex-wrap items-start gap-3 p-4 sm:p-6">
        <span className={`grid size-10 shrink-0 place-items-center rounded-lg [&>svg]:size-5 ${tone === "danger" ? "bg-accent/12 text-accent" : "bg-pop-soft text-pop-dark dark:text-pop"}`}>{icon}</span>
        <div className="min-w-0 flex-1 basis-56">
          <h2 className="font-semibold">{title}</h2>
          {text && <p className="mt-0.5 text-sm text-muted">{text}</p>}
        </div>
        {action}
      </div>
      {children && <div className="border-t border-line p-4 sm:p-6">{children}</div>}
    </Card>
  );
}

// ---- social / digilocker ------------------------------------------------------------------

function DigiLocker() {
  const query = useApi<{ account: { verifiedName: string; aadhaarVerified: boolean; verifiedAt: string } }>("/digilocker/me");
  const connect = useAction(() => startOAuth("digilocker"));
  const [confirm, setConfirm] = useState(false);
  const disconnect = useAction(() => api("/digilocker/me", { method: "DELETE" }), { invalidate: ["/digilocker"], success: "Disconnected", onSuccess: () => setConfirm(false) });
  return (
    <>
      <Panel
        icon={<ShieldCheck />}
        title="DigiLocker"
        text="Agreements are signed with your DigiLocker identity, so both sides know who signed."
        action={query.data ? <Button variant="danger" size="sm" className="w-full sm:w-auto" onClick={() => setConfirm(true)}>Disconnect</Button> : query.isPending ? null : <Button className="w-full sm:w-auto" loading={connect.isPending} onClick={() => connect.mutate(undefined)}>Connect DigiLocker</Button>}
      >
        {query.isPending ? null : query.data ? (
          <dl className="grid gap-4 sm:grid-cols-3">
            <div><dt className="text-xs font-medium text-muted">Verified name</dt><dd className="mt-0.5 text-sm font-medium">{query.data.account.verifiedName}</dd></div>
            <div><dt className="text-xs font-medium text-muted">Aadhaar</dt><dd className="mt-0.5"><Badge tone={query.data.account.aadhaarVerified ? "green" : "gray"}>{query.data.account.aadhaarVerified ? "Aadhaar verified" : "Not checked"}</Badge></dd></div>
            <div><dt className="text-xs font-medium text-muted">Verified on</dt><dd className="mt-0.5 flex items-center gap-1.5 text-sm font-medium"><CheckCircle2 className="size-4 text-green-600" />{formatDate(query.data.account.verifiedAt)}</dd></div>
          </dl>
        ) : <p className="text-sm text-muted">Not connected yet. You need it to sign agreements.</p>}
      </Panel>
      <ConfirmModal open={confirm} onClose={() => setConfirm(false)} title="Disconnect DigiLocker?" text="Agreements you've already signed stay valid. You'll need to reconnect to sign new ones." confirmLabel="Disconnect" danger loading={disconnect.isPending} onConfirm={() => disconnect.mutate(undefined)} />
    </>
  );
}

// ---- addresses ----------------------------------------------------------------------------

function Addresses() {
  const query = useApi<{ items: Address[] }>("/addresses");
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const opts = { invalidate: ["/addresses"] };
  const makeDefault = useAction((id: string) => api(`/addresses/${id}/default`, { method: "PATCH" }), opts);
  const remove = useAction((id: string) => api(`/addresses/${id}`, { method: "DELETE" }), { ...opts, success: "Address removed" });
  return (
    <>
      <Panel
        icon={<MapPin />}
        title="Shipping addresses"
        text="Used when a brand needs to ship you a product. Only the brand on an active agreement can see your default address."
        action={<Button size="sm" className="w-full sm:w-auto" onClick={() => setEditing("new")}><Plus className="size-3.5" /> Add address</Button>}
      >
        <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No addresses saved" />}>
          {({ items }) => (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {items.map((a) => (
                <div key={a.id} className="flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-wash p-4">
                  <address className="min-w-0 flex-1 break-words text-sm not-italic">
                    <p className="flex flex-wrap items-center gap-2 font-medium">{a.label ?? "Address"} {a.isDefault && <Badge tone="blue">Default</Badge>}</p>
                    <p className="mt-1 text-muted">{a.recipientName} · {a.phone}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.city}, {a.state} {a.postalCode}, {a.country}</p>
                  </address>
                  <div className="flex flex-wrap gap-1.5">
                    {!a.isDefault && <Button size="sm" variant="ghost" onClick={() => makeDefault.mutate(a.id)}>Make default</Button>}
                    <Button size="sm" variant="ghost" onClick={() => setEditing(a)}>Edit</Button>
                    <ConfirmButton size="sm" variant="subtle" onConfirm={() => remove.mutate(a.id)} confirm={{ title: "Delete this address?", text: "It is removed from your account for good.", confirmLabel: "Delete", tone: "danger" }}>Delete</ConfirmButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </QueryState>
      </Panel>
      {editing && <AddressModal address={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function AddressModal({ address, onClose }: { address: Address | null; onClose: () => void }) {
  const [v, setV] = useState({ label: address?.label ?? "", recipientName: address?.recipientName ?? "", phone: address?.phone ?? "", line1: address?.line1 ?? "", line2: address?.line2 ?? "", city: address?.city ?? "", state: address?.state ?? "", postalCode: address?.postalCode ?? "", country: address?.country ?? "India" });
  const set = (k: keyof typeof v, val: string) => setV((s) => ({ ...s, [k]: val }));
  const dirty = useDirty(v);
  const save = useAction(
    () => {
      const body = { label: v.label.trim() || null, recipientName: v.recipientName.trim(), phone: v.phone.trim(), line1: v.line1.trim(), line2: v.line2.trim() || null, city: v.city.trim(), state: v.state.trim(), postalCode: v.postalCode.trim(), country: v.country.trim() };
      return address ? api(`/addresses/${address.id}`, { method: "PATCH", body }) : api("/addresses", { method: "POST", body });
    },
    { invalidate: ["/addresses"], success: "Address saved", onSuccess: onClose },
  );
  const f = fieldErrors(save.error);
  return (
    <Modal open onClose={onClose} wide tone="info" title={address ? "Edit address" : "Add address"} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={(!!address && !dirty) || [v.recipientName, v.phone, v.line1, v.city, v.state, v.postalCode, v.country].some((x) => !x.trim())} onClick={() => save.mutate(undefined)}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Label (Home, Work…)" value={v.label} onChange={(e) => set("label", e.target.value)} error={f.label} />
        <TextField label="Recipient name" value={v.recipientName} onChange={(e) => set("recipientName", e.target.value)} error={f.recipientName} />
        <TextField label="Phone" value={v.phone} onChange={(e) => set("phone", e.target.value)} error={f.phone} placeholder="+919876543210" />
        <TextField label="Country" value={v.country} onChange={(e) => set("country", e.target.value)} error={f.country} />
        <TextField className="sm:col-span-2" label="Address line 1" value={v.line1} onChange={(e) => set("line1", e.target.value)} error={f.line1} />
        <TextField className="sm:col-span-2" label="Address line 2" value={v.line2} onChange={(e) => set("line2", e.target.value)} error={f.line2} />
        <TextField label="City" value={v.city} onChange={(e) => set("city", e.target.value)} error={f.city} />
        <TextField label="State" value={v.state} onChange={(e) => set("state", e.target.value)} error={f.state} />
        <TextField label="Postal code" value={v.postalCode} onChange={(e) => set("postalCode", e.target.value)} error={f.postalCode} />
      </div>
    </Modal>
  );
}

// ---- verification / security --------------------------------------------------------------

function OtpRow({ channel, target, verified, onTarget }: { channel: "EMAIL" | "PHONE"; target: string; verified: boolean; onTarget?: (v: string) => void }) {
  const { reload } = useAuth();
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const send = useAction(() => api("/auth/otp/send", { method: "POST", body: { channel, target } }), { success: "Code sent", onSuccess: () => setSent(true) });
  const verify = useAction(() => api("/auth/otp/verify", { method: "POST", body: { channel, target, code: code.trim() } }), { success: "Verified", onSuccess: () => { setSent(false); void reload(); } });
  return (
    <div className="space-y-3 rounded-xl border border-line p-4">
      <div className="flex items-center justify-between gap-3"><p className="font-medium">{channel === "EMAIL" ? "Email" : "Phone"}</p>{verified ? <Badge tone="green"><CheckCircle2 className="mr-1 size-3" />Verified</Badge> : <Badge tone="amber">Not verified</Badge>}</div>
      {onTarget ? <TextField label="Number" value={target} onChange={(e) => onTarget(e.target.value)} placeholder="+919876543210" disabled={verified} /> : <p className="text-sm text-muted">{target}</p>}
      {!verified && (
        <div className="flex flex-wrap items-end gap-2">
          <Button variant="ghost" size="sm" loading={send.isPending} disabled={!target} onClick={() => send.mutate(undefined)}>{sent ? "Resend code" : "Send code"}</Button>
          {sent && (<><TextField className="w-36" label="6-digit code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} /><Button size="sm" loading={verify.isPending} disabled={code.length !== 6} onClick={() => verify.mutate(undefined)}>Verify</Button></>)}
        </div>
      )}
    </div>
  );
}

function Verify() {
  const { user } = useAuth();
  const [phone, setPhone] = useState(user?.phone ?? "");
  return (
    <Panel icon={<CheckCircle2 />} title="Verification" text="Verified contact details protect your account and are needed for some actions.">
      <div className="grid gap-4 md:grid-cols-2">
        <OtpRow channel="PHONE" target={phone} onTarget={setPhone} verified={!!user?.phoneVerifiedAt} />
      </div>
    </Panel>
  );
}

function Security() {
  const { logout } = useAuth();
  const router = useRouter();
  const [del, setDel] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  // Google-only accounts have no password, so there is nothing to change and none to ask for.
  const me = useApi<{ hasPassword: boolean }>("/auth/me");
  const hasPassword = me.data?.hasPassword;
  const everywhere = useAction(() => api("/auth/logout", { method: "POST", body: { allDevices: true } }), { onSuccess: () => void logout().then(() => router.replace("/login")) });
  const activity = useApi<{ items?: { id: string; action: string; createdAt: string }[]; activity?: { id: string; action: string; createdAt: string }[] }>("/auth/me/activity", { limit: 10 });
  const rows = activity.data?.items ?? activity.data?.activity ?? [];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-2">
        {hasPassword === true && <ChangePassword />}
        {hasPassword === false && <Panel icon={<KeyRound />} title="Sign-in" text="You sign in with Google, so this account has no password. To add one, sign out and use “Forgot password” on the sign-in page." />}
        <Panel icon={<MonitorSmartphone />} title="Sessions" text="Recent activity on your account." action={<Button variant="ghost" size="sm" className="w-full sm:w-auto" onClick={() => setConfirmAll(true)}>Sign out of all devices</Button>}>
          {rows.length > 0 ? <ul className="divide-y divide-line text-sm">{rows.map((r) => <li key={r.id} className="flex flex-wrap justify-between gap-x-3 py-2"><span>{humanize(r.action)}</span><span className="text-xs text-muted">{formatDateTime(r.createdAt)}</span></li>)}</ul> : <p className="text-sm text-muted">No recent activity.</p>}
        </Panel>
      </div>
      <ConfirmModal open={confirmAll} onClose={() => setConfirmAll(false)} title="Sign out of all devices?" text="Every device where you are signed in, including this one, will need to sign in again." confirmLabel="Sign out everywhere" loading={everywhere.isPending} onConfirm={() => everywhere.mutate(undefined)} />
      <Panel tone="danger" icon={<Trash2 />} title="Delete account" text="Your account is hidden at once and deleted for good after a waiting period." action={<Button variant="danger" size="sm" className="w-full sm:w-auto" disabled={hasPassword === undefined} onClick={() => setDel(true)}>Delete my account</Button>} />
      {del && hasPassword !== undefined && <DeleteAccountModal hasPassword={hasPassword} onClose={() => setDel(false)} />}
    </div>
  );
}

function ChangePassword() {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const change = useAction(() => replaceSession("/auth/password/change", { currentPassword: cur, newPassword: next }), { success: "Password changed. Other devices were signed out.", onSuccess: () => { setCur(""); setNext(""); } });
  const f = fieldErrors(change.error);
  return (
    <Panel icon={<KeyRound />} title="Change password" text="You'll be signed out of your other devices.">
      <div className="space-y-4">
        <TextField label="Current password" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} error={f.currentPassword} />
        <TextField label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} error={f.newPassword} hint="At least 8 characters" />
        <Button className="w-full sm:w-auto" loading={change.isPending} disabled={!cur || !next} onClick={() => change.mutate(undefined)}>Update password</Button>
      </div>
    </Panel>
  );
}

type Blocker = { type: "AGREEMENTS" | "PAYOUTS" | "PAYMENTS" | "SUBSCRIPTION"; message: string };

const BLOCKER_LINKS: Record<Blocker["type"], { href: string; label: string }> = {
  AGREEMENTS: { href: "/agreements", label: "View agreements" },
  PAYOUTS: { href: "/earnings", label: "View earnings" },
  PAYMENTS: { href: "/agreements", label: "View agreements" },
  SUBSCRIPTION: { href: "/billing", label: "Manage plan" },
};

/** Shows what is in the way before anything is typed; otherwise asks for confirmation. */
function DeleteAccountModal({ hasPassword, onClose }: { hasPassword: boolean; onClose: () => void }) {
  const { logout } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [confirmText, setConfirmText] = useState("");
  const [password, setPassword] = useState("");
  const preview = useApi<{ graceDays: number; blockers: Blocker[] }>("/auth/me/deletion", undefined, { staleTime: 0 });
  // A Google-only account is asked for an emailed code by the step-up prompt when this is refused.
  const remove = useAction(() => api<{ deletionScheduledAt: string }>("/auth/me", { method: "DELETE", body: { confirm: "DELETE", password: hasPassword ? password : undefined } }), {
    onSuccess: ({ deletionScheduledAt }) => {
      toast.success(`Your account will be deleted on ${formatDate(deletionScheduledAt)}. Sign in before then to keep it.`);
      void logout().then(() => router.replace("/"));
    },
  });
  const blocked = (preview.data?.blockers.length ?? 0) > 0;
  const incomplete = confirmText !== "DELETE" || (hasPassword && !password);
  return (
    <Modal
      open
      onClose={onClose}
      title="Delete account"
      footer={blocked || !preview.data ? <Button variant="ghost" onClick={onClose}>Close</Button> : <><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" loading={remove.isPending} disabled={incomplete} onClick={() => remove.mutate(undefined)}>Delete account</Button></>}
    >
      <QueryState query={preview}>
        {({ graceDays, blockers }) => blockers.length > 0 ? (
          <div className="space-y-3 text-sm">
            <p>You can&apos;t delete your account yet. Finish these first:</p>
            <ul className="space-y-2">
              {blockers.map((b) => (
                <li key={b.type} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-3">
                  <span className="first-letter:uppercase">{b.message}</span>
                  <Link href={BLOCKER_LINKS[b.type].href} onClick={onClose} className="btn-ghost">{BLOCKER_LINKS[b.type].label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            <p>Your account is hidden and signed out now, and deleted after <strong>{graceDays} days</strong>. Sign in before then to keep it.</p>
            <dl className="space-y-3 rounded-xl bg-wash p-4">
              <div><dt className="font-medium">Right away</dt><dd className="text-muted">Open applications and invitations are closed and live campaigns are paused. Signing back in does not reopen them.</dd></div>
              <div><dt className="font-medium">Deleted after {graceDays} days</dt><dd className="text-muted">Your name, contact details, profile, pictures, bank details, addresses, connected accounts, follows and chat messages.</dd></div>
              <div><dt className="font-medium">Kept for records</dt><dd className="text-muted">Agreements, payments, reviews and support tickets, without your personal details on your profile.</dd></div>
            </dl>
            {hasPassword ? <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /> : <p className="text-muted">We&apos;ll email you a code to confirm it&apos;s you.</p>}
            <TextField label='Type "DELETE" to confirm' value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
          </div>
        )}
      </QueryState>
    </Modal>
  );
}
