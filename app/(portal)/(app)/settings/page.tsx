"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Camera, CheckCircle2, Plus, ShieldCheck } from "lucide-react";
import { Avatar, Badge, Button, Card, ChipSelect, ConfirmModal, Empty, ErrorBox, Modal, PageHeader, QueryState, SectionTitle, SelectField, StatusBadge, Switch, TextAreaField, TextField } from "@/components/ui";
import { api, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { compact, formatDate, formatDateTime, humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { startOAuth } from "@/lib/oauth";
import { useAction, useApi } from "@/lib/query";
import { useTab } from "@/lib/tabs";
import { uploadFile } from "@/lib/upload";
import type { Address, SocialAccount } from "@/lib/types";

type Tab = "profile" | "social" | "digilocker" | "addresses" | "verify" | "security";
const TITLES: Record<Tab, string> = { profile: "Profile", social: "Social accounts", digilocker: "DigiLocker", addresses: "Addresses", verify: "Verification", security: "Security" };
const csv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export default function SettingsPage() {
  const { role } = useAuth();
  const creator = role === "CREATOR";
  const tab = useTab<Tab>(creator ? ["profile", "social", "digilocker", "addresses", "verify", "security"] : ["profile", "digilocker", "verify", "security"], "profile");
  return (
    <>
      <PageHeader title={TITLES[tab]} />
      {tab === "profile" && (creator ? <CreatorProfileForm /> : <BrandProfileForm />)}
      {tab === "social" && <Social />}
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

function CreatorProfileForm() {
  const { creator, user, reload } = useAuth();
  const { options } = useMeta();
  const p = creator!;
  const [v, setV] = useState({ displayName: p.displayName, handle: p.handle ?? "", bio: p.bio ?? "", country: p.country ?? "", city: p.city ?? "", languages: p.languages.join(", "), formats: p.formats.join(", "), startingRate: p.startingRate?.toString() ?? "", openToOffers: p.openToOffers, isAvailable: p.isAvailable });
  const [niches, setNiches] = useState(p.niches);
  const [platforms, setPlatforms] = useState<string[]>(p.platforms);
  const [avatarUploadId, setAvatarUploadId] = useState<string>();
  const save = useAction(
    () => api("/creators/me", { method: "PATCH", body: { displayName: v.displayName.trim(), handle: v.handle.trim().toLowerCase() || undefined, bio: v.bio.trim() || null, country: v.country.trim() || null, city: v.city.trim() || null, languages: csv(v.languages), formats: csv(v.formats), startingRate: v.startingRate === "" ? null : Number(v.startingRate), niches, platforms, openToOffers: v.openToOffers, isAvailable: v.isAvailable, avatarUploadId } }),
    { success: "Profile saved", onSuccess: () => void reload(), silent: true },
  );
  const f = fieldErrors(save.error);
  const set = (k: keyof typeof v, val: string | boolean) => setV((s) => ({ ...s, [k]: val }));
  return (
    <Card className="max-w-3xl space-y-4">
      <ImagePicker name={p.displayName} src={p.avatarUrl} purpose="AVATAR" onUploaded={setAvatarUploadId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Email" type="email" value={p.email ?? user?.email ?? ""} readOnly hint="Your sign-in email. It can't be changed here." />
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
      {save.error && !Object.keys(f).length && <ErrorBox error={save.error} />}
      <div className="flex justify-end"><Button loading={save.isPending} onClick={() => save.mutate(undefined)}>Save changes</Button></div>
    </Card>
  );
}

function BrandProfileForm() {
  const { brand, reload } = useAuth();
  const { options } = useMeta();
  const p = brand!;
  const [v, setV] = useState({ companyName: p.companyName, handle: p.handle ?? "", websiteUrl: p.websiteUrl ?? "", description: p.description ?? "", industry: p.industry ?? "", accountType: p.accountType, contactRole: p.contactRole ?? "", countries: p.targetCountries.join(", "), languages: p.targetLanguages.join(", ") });
  const [niches, setNiches] = useState(p.targetNiches);
  const [platforms, setPlatforms] = useState<string[]>(p.targetPlatforms);
  const [logoUploadId, setLogoUploadId] = useState<string>();
  const save = useAction(
    () => api("/brands/me", { method: "PATCH", body: { companyName: v.companyName.trim(), handle: v.handle.trim().toLowerCase() || undefined, websiteUrl: v.websiteUrl.trim() || null, description: v.description.trim() || null, industry: v.industry || null, accountType: v.accountType, contactRole: v.contactRole.trim() || null, targetNiches: niches.length ? niches : undefined, targetPlatforms: platforms.length ? platforms : undefined, targetCountries: csv(v.countries), targetLanguages: csv(v.languages), logoUploadId } }),
    { success: "Profile saved", onSuccess: () => void reload(), silent: true },
  );
  const f = fieldErrors(save.error);
  const set = (k: keyof typeof v, val: string) => setV((s) => ({ ...s, [k]: val }));
  return (
    <Card className="max-w-3xl space-y-4">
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
      {save.error && !Object.keys(f).length && <ErrorBox error={save.error} />}
      <div className="flex justify-end"><Button loading={save.isPending} onClick={() => save.mutate(undefined)}>Save changes</Button></div>
    </Card>
  );
}

// ---- social / digilocker ------------------------------------------------------------------

/** Platforms creators may connect right now (set NEXT_PUBLIC_SOCIAL_PLATFORMS=YOUTUBE,INSTAGRAM,FACEBOOK to enable more). */
const ENABLED_PLATFORMS = (process.env.NEXT_PUBLIC_SOCIAL_PLATFORMS ?? "YOUTUBE").split(",").map((p) => p.trim().toUpperCase()).filter(Boolean);

function Social() {
  const { options } = useMeta();
  const query = useApi<{ accounts: SocialAccount[] }>("/social/accounts");
  const connect = useAction((platform: string) => startOAuth({ social: platform.toLowerCase() }));
  const opts = { invalidate: ["/social"] };
  const sync = useAction((id: string) => api(`/social/accounts/${id}/sync`, { method: "POST" }), { ...opts, success: "Stats refreshed" });
  const primary = useAction((id: string) => api(`/social/accounts/${id}/primary`, { method: "PATCH" }), { ...opts, success: "Primary account updated" });
  const remove = useAction((id: string) => api(`/social/accounts/${id}`, { method: "DELETE" }), { ...opts, success: "Disconnected" });
  return (
    <div className="max-w-3xl space-y-4">
      <p className="text-sm text-muted">Connect your accounts so brands can see real follower and engagement numbers. We only read public stats.</p>
      <QueryState query={query}>
        {({ accounts }) => (
          <>
            {accounts.length === 0 && <Empty title="No accounts connected" />}
            {accounts.map((a) => (
              <Card key={a.id} className="space-y-3 !p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={a.displayName ?? a.handle} src={a.avatarUrl} size={40} />
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{humanize(a.platform)} · @{a.handle}</p><p className="text-xs text-muted">{compact(a.followersCount)} followers · {a.engagementRate != null ? `${a.engagementRate}% engagement` : "engagement n/a"} · synced {formatDate(a.lastSyncedAt)}</p></div>
                </div>
                <div className="flex flex-wrap items-center gap-2"><StatusBadge status={a.status} />{a.isPrimary && <Badge tone="blue">Primary</Badge>}</div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                  {a.status !== "CONNECTED" && <Button className="min-h-10" loading={connect.isPending && connect.variables === a.platform} onClick={() => connect.mutate(a.platform)}>Reconnect</Button>}
                  <Button className="min-h-10" variant="ghost" loading={sync.isPending && sync.variables === a.id} onClick={() => sync.mutate(a.id)}>Refresh</Button>
                  {!a.isPrimary && <Button className="min-h-10" variant="ghost" onClick={() => primary.mutate(a.id)}>Make primary</Button>}
                  <Button className="min-h-10" variant="subtle" onClick={() => remove.mutate(a.id)}>Disconnect</Button>
                </div>
              </Card>
            ))}
            <div className="grid gap-2 sm:flex sm:flex-wrap">
              {options("platforms")
                .filter((p) => ENABLED_PLATFORMS.includes(p.value) && !accounts.some((a) => a.platform === p.value))
                .map((p) => <Button key={p.value} className="min-h-10" variant="ghost" loading={connect.isPending && connect.variables === p.value} disabled={connect.isPending} onClick={() => connect.mutate(p.value)}><Plus className="size-3.5" /> Connect {p.label}</Button>)}
            </div>
          </>
        )}
      </QueryState>
    </div>
  );
}

function DigiLocker() {
  const query = useApi<{ account: { verifiedName: string; maskedIdentifier: string; verifiedAt: string } }>("/digilocker/me");
  const connect = useAction(() => startOAuth("digilocker"));
  const [confirm, setConfirm] = useState(false);
  const disconnect = useAction(() => api("/digilocker/me", { method: "DELETE" }), { invalidate: ["/digilocker"], success: "Disconnected", onSuccess: () => setConfirm(false) });
  return (
    <Card className="max-w-2xl space-y-3">
      <SectionTitle>DigiLocker</SectionTitle>
      <p className="text-sm text-muted">Agreements are signed with your DigiLocker identity, so both sides know who signed.</p>
      {query.isPending ? null : query.data ? (
        <>
          <p className="flex items-center gap-2 text-sm"><ShieldCheck className="size-4 text-green-600" /><b>{query.data.account.verifiedName}</b> · {query.data.account.maskedIdentifier} · verified {formatDate(query.data.account.verifiedAt)}</p>
          <Button variant="danger" size="sm" onClick={() => setConfirm(true)}>Disconnect</Button>
        </>
      ) : <Button loading={connect.isPending} onClick={() => connect.mutate(undefined)}>Connect DigiLocker</Button>}
      <ConfirmModal open={confirm} onClose={() => setConfirm(false)} title="Disconnect DigiLocker?" text="Agreements you've already signed stay valid. You'll need to reconnect to sign new ones." confirmLabel="Disconnect" danger loading={disconnect.isPending} onConfirm={() => disconnect.mutate(undefined)} />
    </Card>
  );
}

// ---- addresses ----------------------------------------------------------------------------

function Addresses() {
  const query = useApi<{ addresses: Address[] }>("/addresses");
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const opts = { invalidate: ["/addresses"] };
  const makeDefault = useAction((id: string) => api(`/addresses/${id}/default`, { method: "PATCH" }), opts);
  const remove = useAction((id: string) => api(`/addresses/${id}`, { method: "DELETE" }), { ...opts, success: "Address removed" });
  return (
    <div className="max-w-3xl space-y-4">
      <p className="text-sm text-muted">Used when a brand needs to ship you a product. Only the brand on an active agreement can see your default address.</p>
      <div className="flex justify-end"><Button size="sm" onClick={() => setEditing("new")}><Plus className="size-3.5" /> Add address</Button></div>
      <QueryState query={query} isEmpty={(d) => d.addresses.length === 0} empty={<Empty title="No addresses saved" />}>
        {({ addresses }) => addresses.map((a) => (
          <Card key={a.id} className="flex flex-wrap items-start gap-3 !p-4">
            <address className="min-w-0 flex-1 text-sm not-italic">
              <p className="font-medium">{a.label ?? "Address"} {a.isDefault && <Badge tone="blue">Default</Badge>}</p>
              <p className="text-muted">{a.recipientName} · {a.phone}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.city}, {a.state} {a.postalCode}, {a.country}</p>
            </address>
            <div className="flex gap-1.5">
              {!a.isDefault && <Button size="sm" variant="ghost" onClick={() => makeDefault.mutate(a.id)}>Make default</Button>}
              <Button size="sm" variant="ghost" onClick={() => setEditing(a)}>Edit</Button>
              <Button size="sm" variant="subtle" onClick={() => remove.mutate(a.id)}>Delete</Button>
            </div>
          </Card>
        ))}
      </QueryState>
      {editing && <AddressModal address={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AddressModal({ address, onClose }: { address: Address | null; onClose: () => void }) {
  const [v, setV] = useState({ label: address?.label ?? "", recipientName: address?.recipientName ?? "", phone: address?.phone ?? "", line1: address?.line1 ?? "", line2: address?.line2 ?? "", city: address?.city ?? "", state: address?.state ?? "", postalCode: address?.postalCode ?? "", country: address?.country ?? "India" });
  const set = (k: keyof typeof v, val: string) => setV((s) => ({ ...s, [k]: val }));
  const save = useAction(
    () => {
      const body = { label: v.label.trim() || null, recipientName: v.recipientName.trim(), phone: v.phone.trim(), line1: v.line1.trim(), line2: v.line2.trim() || null, city: v.city.trim(), state: v.state.trim(), postalCode: v.postalCode.trim(), country: v.country.trim() };
      return address ? api(`/addresses/${address.id}`, { method: "PATCH", body }) : api("/addresses", { method: "POST", body });
    },
    { invalidate: ["/addresses"], success: "Address saved", onSuccess: onClose, silent: true },
  );
  const f = fieldErrors(save.error);
  return (
    <Modal open onClose={onClose} wide title={address ? "Edit address" : "Add address"} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate(undefined)}>Save</Button></>}>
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
      {save.error && !Object.keys(f).length && <div className="mt-4"><ErrorBox error={save.error} /></div>}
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
    <div className="max-w-xl space-y-4">
      <p className="text-sm text-muted">Verified contact details protect your account and are needed for some actions.</p>
      <OtpRow channel="PHONE" target={phone} onTarget={setPhone} verified={!!user?.phoneVerifiedAt} />
    </div>
  );
}

function Security() {
  const { logout, user } = useAuth();
  const router = useRouter();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [del, setDel] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [delPassword, setDelPassword] = useState("");
  const change = useAction(() => api("/auth/password/change", { method: "POST", body: { currentPassword: cur, newPassword: next } }), { success: "Password changed. Other devices were signed out.", onSuccess: () => { setCur(""); setNext(""); }, silent: true });
  const f = fieldErrors(change.error);
  const everywhere = useAction(() => api("/auth/logout", { method: "POST", body: { allDevices: true } }), { onSuccess: () => void logout().then(() => router.replace("/login")) });
  const remove = useAction(() => api("/auth/me", { method: "DELETE", body: { confirm: "DELETE", password: delPassword || undefined } }), { onSuccess: () => void logout().then(() => router.replace("/")) });
  const activity = useApi<{ items?: { id: string; action: string; createdAt: string }[]; activity?: { id: string; action: string; createdAt: string }[] }>("/auth/me/activity", { limit: 10 });
  const rows = activity.data?.items ?? activity.data?.activity ?? [];

  return (
    <div className="max-w-xl space-y-6">
      <Card className="space-y-4">
        <SectionTitle>Change password</SectionTitle>
        <TextField label="Current password" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} error={f.currentPassword} />
        <TextField label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} error={f.newPassword} hint="At least 8 characters" />
        {change.error && !Object.keys(f).length && <ErrorBox error={change.error} />}
        <Button loading={change.isPending} disabled={!cur || !next} onClick={() => change.mutate(undefined)}>Update password</Button>
      </Card>
      <Card className="space-y-3">
        <SectionTitle>Sessions</SectionTitle>
        <Button variant="ghost" size="sm" loading={everywhere.isPending} onClick={() => everywhere.mutate(undefined)}>Sign out of all devices</Button>
        {rows.length > 0 && <ul className="divide-y divide-line text-sm">{rows.map((r) => <li key={r.id} className="flex justify-between py-2"><span>{humanize(r.action)}</span><span className="text-xs text-muted">{formatDateTime(r.createdAt)}</span></li>)}</ul>}
      </Card>
      <Card className="space-y-3 !border-accent/30">
        <SectionTitle>Delete account</SectionTitle>
        <p className="text-sm text-muted">Your profile is anonymised and you're signed out everywhere. This can't be undone.</p>
        <Button variant="danger" size="sm" onClick={() => setDel(true)}>Delete my account</Button>
      </Card>
      <Modal open={del} onClose={() => setDel(false)} title="Delete account" footer={<><Button variant="ghost" onClick={() => setDel(false)}>Cancel</Button><Button variant="danger" loading={remove.isPending} disabled={confirmText !== "DELETE"} onClick={() => remove.mutate(undefined)}>Delete forever</Button></>}>
        <div className="space-y-4">
          <TextField label='Type "DELETE" to confirm' value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
          {user?.email && <TextField label="Password" type="password" value={delPassword} onChange={(e) => setDelPassword(e.target.value)} hint="Required if your account has one." />}
        </div>
      </Modal>
    </div>
  );
}
