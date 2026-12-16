"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, Trash2 } from "lucide-react";
import { Button, Empty, PageHeader, Pagination, QueryState } from "@/components/ui";
import { api } from "@/lib/api";
import { cn, timeAgo } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";
import type { AppNotification, Paged } from "@/lib/types";

type List = Paged<AppNotification> & { unreadCount: number };

function target(n: AppNotification): string | null {
  const d = n.data ?? {};
  if (typeof d.conversationId === "string") return `/messages/${d.conversationId}`;
  if (typeof d.agreementId === "string") return `/agreements/${d.agreementId}`;
  if (typeof d.campaignId === "string") return `/campaigns/${d.campaignId}`;
  if (typeof d.ticketId === "string") return `/support/${d.ticketId}`;
  if (d.screen === "profile") return "/settings";
  return null;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const query = useApi<List>("/notifications", { page, limit: 20 }, { keep: true });
  const opts = { invalidate: ["/notifications"] };
  const read = useAction((id: string) => api(`/notifications/${id}/read`, { method: "PATCH" }), { ...opts, silent: true });
  const readAll = useAction(() => api("/notifications/read-all", { method: "POST" }), opts);
  const clear = useAction(() => api("/notifications/read", { method: "DELETE" }), { ...opts, success: "Cleared" });
  const del = useAction((id: string) => api(`/notifications/${id}`, { method: "DELETE" }), opts);

  return (
    <>
      <PageHeader title="Notifications" actions={<><Button variant="ghost" size="sm" loading={readAll.isPending} onClick={() => readAll.mutate(undefined)}>Mark all read</Button><Button variant="ghost" size="sm" loading={clear.isPending} onClick={() => clear.mutate(undefined)}>Clear read</Button></>} />
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="You're all caught up" icon={<Bell className="size-5" />} />}>
        {(d) => (
          <>
            <div className="card divide-y divide-line overflow-hidden !p-0">
              {d.items.map((n) => {
                const href = target(n);
                return (
                  <div key={n.id} className={cn("flex items-start gap-3 px-4 py-3", !n.isRead && "bg-pop-soft/50")}>
                    <span className={cn("mt-2 size-2 shrink-0 rounded-full", n.isRead ? "bg-transparent" : "bg-accent")} />
                    <button type="button" className="min-w-0 flex-1 cursor-pointer text-left" onClick={() => { if (!n.isRead) read.mutate(n.id); if (href) router.push(href); }}>
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-sm text-muted">{n.body}</p>
                      <p className="mt-0.5 text-xs text-muted">{timeAgo(n.createdAt)}</p>
                    </button>
                    <button type="button" aria-label="Delete" className="cursor-pointer p-1 text-muted hover:text-accent" onClick={() => del.mutate(n.id)}><Trash2 className="size-4" /></button>
                  </div>
                );
              })}
            </div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
