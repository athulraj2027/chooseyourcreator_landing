"use client";

import Link from "next/link";
import { useState } from "react";
import { BudgetField, Button, Modal, SelectField, TextAreaField } from "@/components/ui";
import { api, fieldErrors, newIdempotencyKey } from "@/lib/api";
import { humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { Campaign, CreatorProfile, Paged } from "@/lib/types";

export function InviteModal({ creator, onClose }: { creator: CreatorProfile; onClose: () => void }) {
  const campaigns = useApi<Paged<Campaign>>("/campaigns/mine", { status: "OPEN", limit: 50 });
  const [campaignId, setCampaignId] = useState("");
  const [platform, setPlatform] = useState("");
  const [rate, setRate] = useState("");
  const [message, setMessage] = useState("");

  const [openedAt] = useState(() => Date.now());
  // An ended campaign stays OPEN but takes no more invitations.
  const items = (campaigns.data?.items ?? []).filter((c) => new Date(c.endDate).getTime() > openedAt);
  const campaign = items.find((c) => c.id === campaignId);
  const platforms = (campaign?.platformQuotas?.map((q) => q.platform) ?? []).filter((p) => creator.platforms.includes(p));

  const send = useAction(
    () =>
      api(`/campaigns/${campaignId}/invitations`, {
        method: "POST",
        body: { invitations: [{ creatorId: creator.id, targetPlatform: platform, offeredRate: Number(rate), message: message.trim() || undefined }] },
        idempotencyKey: newIdempotencyKey(),
      }),
    { invalidate: ["/campaigns"], success: `Invitation sent to ${creator.displayName}`, onSuccess: onClose },
  );
  const f = fieldErrors(send.error);

  return (
    <Modal open onClose={onClose} tone="success" title={`Invite ${creator.displayName}`} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={send.isPending} disabled={!campaignId || !platform || !rate} onClick={() => send.mutate(undefined)}>Send invitation</Button></>}>
      <div className="space-y-4">
        {campaigns.data && items.length === 0 ? (
          <p className="text-sm text-muted">You need an open campaign that hasn't ended to invite creators. <Link href="/campaigns/new" className="underline">Create one</Link>.</p>
        ) : (
          <>
            <SelectField label="Campaign" value={campaignId} placeholder="Choose a campaign" onChange={(e) => { setCampaignId(e.target.value); setPlatform(""); const c = items.find((x) => x.id === e.target.value); if (c) setRate(String(c.budgetMinPerCreator)); }} options={items.map((c) => ({ value: c.id, label: c.title }))} />
            <SelectField label="Platform" value={platform} placeholder="Choose" onChange={(e) => setPlatform(e.target.value)} options={platforms.map((p) => ({ value: p, label: humanize(p) }))} hint={campaign && platforms.length === 0 ? "This creator isn't on any of the campaign's platforms." : undefined} />
            <BudgetField required label="Offered rate" currency={campaign?.currency ?? "INR"} value={rate} onChange={setRate} error={f["invitations.0.offeredRate"]} />
            <TextAreaField label="Message (optional)" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
          </>
        )}
      </div>
    </Modal>
  );
}
