"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ExternalLink, Plus, Share2 } from "lucide-react";
import { Avatar, Badge, Button, ConfirmButton, Card, Empty, PageHeader, QueryState, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { compact, formatDate, humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { startOAuth } from "@/lib/oauth";
import { useAction, useApi } from "@/lib/query";
import type { SocialAccount } from "@/lib/types";

/** Platforms creators may connect right now (set NEXT_PUBLIC_SOCIAL_PLATFORMS=YOUTUBE,INSTAGRAM,FACEBOOK to enable more). */
const ENABLED_PLATFORMS = (process.env.NEXT_PUBLIC_SOCIAL_PLATFORMS ?? "YOUTUBE").split(",").map((p) => p.trim().toUpperCase()).filter(Boolean);

export default function SocialPage() {
  const { role } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (role && role !== "CREATOR") router.replace("/dashboard");
  }, [role, router]);

  const { options } = useMeta();
  const query = useApi<{ accounts: SocialAccount[] }>("/social/accounts");
  const connect = useAction((platform: string) => startOAuth({ social: platform.toLowerCase() }));
  const opts = { invalidate: ["/social"] };
  const sync = useAction((id: string) => api(`/social/accounts/${id}/sync`, { method: "POST" }), { ...opts, success: "Stats refreshed" });
  const primary = useAction((id: string) => api(`/social/accounts/${id}/primary`, { method: "PATCH" }), { ...opts, success: "Primary account updated" });
  const remove = useAction((id: string) => api(`/social/accounts/${id}`, { method: "DELETE" }), { ...opts, success: "Disconnected" });

  if (role && role !== "CREATOR") return null;
  return (
    <>
      <PageHeader title="Social accounts" subtitle="Optional, but brands check your reach before approving you. We only read public stats and never post for you." />
      <div className="max-w-3xl space-y-4">
        <QueryState query={query}>
          {({ accounts }) => (
            <>
              {accounts.length === 0 && <Empty title="No accounts connected" text={`Connect ${ENABLED_PLATFORMS.map(humanize).join(" or ")} to show brands your real follower and engagement numbers.`} icon={<Share2 className="size-5" />} />}
              {accounts.map((a) => (
                <Card key={a.id} className="space-y-3 !p-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={a.displayName ?? a.handle} src={a.avatarUrl} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{humanize(a.platform)} · @{a.handle}</p>
                      <p className="text-xs text-muted">{compact(a.followersCount)} followers · {a.engagementRate != null ? `${a.engagementRate}% engagement` : "engagement n/a"} · synced {formatDate(a.lastSyncedAt)}</p>
                    </div>
                    {a.profileUrl && (
                      <a href={a.profileUrl} target="_blank" rel="noreferrer" aria-label="Open profile" className="grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-wash hover:text-ink"><ExternalLink className="size-4" /></a>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2"><StatusBadge status={a.status} />{a.isPrimary && <Badge tone="blue">Primary</Badge>}</div>
                  {a.status !== "CONNECTED" && <p className="text-xs text-amber-700 dark:text-amber-400">This connection stopped working. Reconnect to keep your stats up to date.</p>}
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                    {a.status !== "CONNECTED" && <Button className="min-h-10" loading={connect.isPending && connect.variables === a.platform} onClick={() => connect.mutate(a.platform)}>Reconnect</Button>}
                    <Button className="min-h-10" variant="ghost" loading={sync.isPending && sync.variables === a.id} onClick={() => sync.mutate(a.id)}>Refresh</Button>
                    {!a.isPrimary && <Button className="min-h-10" variant="ghost" onClick={() => primary.mutate(a.id)}>Make primary</Button>}
                    <ConfirmButton className="min-h-10" variant="subtle" loading={remove.isPending && remove.variables === a.id} onConfirm={() => remove.mutate(a.id)} confirm={{ title: "Disconnect this account?", text: "We stop tracking its stats, and campaigns that need this platform won't count it. You can connect it again later.", confirmLabel: "Disconnect", tone: "danger" }}>Disconnect</ConfirmButton>
                  </div>
                </Card>
              ))}
              <div className="grid gap-2 sm:flex sm:flex-wrap">
                {options("platforms")
                  .filter((p) => ENABLED_PLATFORMS.includes(p.value) && !accounts.some((a) => a.platform === p.value))
                  .map((p) => (
                    <Button key={p.value} className="min-h-10" variant={accounts.length === 0 ? "primary" : "ghost"} loading={connect.isPending && connect.variables === p.value} disabled={connect.isPending} onClick={() => connect.mutate(p.value)}>
                      <Plus className="size-3.5" /> Connect {p.label}
                    </Button>
                  ))}
              </div>
            </>
          )}
        </QueryState>
      </div>
    </>
  );
}
