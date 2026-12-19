"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PenLine } from "lucide-react";
import { Avatar, Button, Modal } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/query";
import type { Agreement, Paged } from "@/lib/types";

const KEY = "cyc_sign_reminders";
const LATER_MS = 2 * 60 * 60 * 1000;

/** Per agreement: dismissed for good (until the agreement changes) or snoozed until a time. Kept per browser. */
type Memory = Record<string, { dismissed?: boolean; until?: number }>;
function read(): Memory {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Memory;
  } catch {
    return {};
  }
}
const write = (m: Memory) => localStorage.setItem(KEY, JSON.stringify(m));

/**
 * "It's your turn to sign": a modal with Dismiss, Remind me later and Go to the agreement. The creator signs first,
 * then the brand countersigns, so for a brand an agreement only counts once the creator has signed.
 */
export function SignReminderModal() {
  const { role } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const query = useApi<Paged<Agreement>>("/agreements/mine", { status: "PENDING_SIGNATURES", sort: "newest", limit: 20 }, { refetchInterval: 60_000 });
  const [memory, setMemory] = useState<Memory | null>(null);
  useEffect(() => setMemory(read()), []);

  const mine = (query.data?.items ?? []).filter((a) => (role === "BRAND" ? a.creatorSignedAt && !a.brandSignedAt : role === "CREATOR" ? !a.creatorSignedAt : false));
  const now = Date.now();
  const due = memory ? mine.filter((a) => !memory[a.id]?.dismissed && (memory[a.id]?.until ?? 0) <= now) : [];
  const current = due[0];
  // No point nagging on the very page where the agreement is signed.
  if (!current || pathname === `/agreements/${current.id}`) return null;

  const isBrand = role === "BRAND";
  const other = isBrand ? current.creator.displayName : current.brand.companyName;
  const img = isBrand ? current.creator.avatarUrl : current.brand.logoUrl;
  const update = (patch: Memory[string]) => {
    const next = { ...read(), [current.id]: patch };
    write(next);
    setMemory(next);
  };

  return (
    <Modal
      open
      tone="warning"
      onClose={() => update({ until: Date.now() + LATER_MS })}
      title={isBrand ? "The creator has signed. Your turn." : "Your agreement is ready to sign"}
      footer={
        <>
          <Button variant="ghost" onClick={() => update({ dismissed: true })}>Dismiss</Button>
          <Button variant="ghost" onClick={() => update({ until: Date.now() + LATER_MS })}>Remind me later</Button>
          <Button onClick={() => { update({ until: Date.now() + LATER_MS }); router.push(`/agreements/${current.id}`); }}><PenLine className="size-4" />Go to agreement</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-line bg-wash p-3">
          <Avatar name={other} src={img} size={44} />
          <div className="min-w-0">
            <p className="truncate font-medium">{current.campaignTitle}</p>
            <p className="truncate text-xs text-muted">{isBrand ? "Creator" : "Brand"}: {other} · {current.agreementNumber}</p>
          </div>
        </div>
        <p className="text-sm text-muted">
          {isBrand
            ? `${other} has already signed. Review the terms and countersign so the work can start.`
            : `The creator signs first, then ${other} countersigns. Review the terms and sign with DigiLocker to get things moving.`}
        </p>
        {due.length > 1 && <p className="text-xs text-muted">{due.length - 1} more agreement{due.length === 2 ? "" : "s"} waiting for you after this one.</p>}
      </div>
    </Modal>
  );
}
