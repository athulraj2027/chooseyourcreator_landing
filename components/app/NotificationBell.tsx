"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Bell, CheckCheck } from "lucide-react";
import { Modal } from "@/components/ui";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { notificationTarget } from "@/lib/notifications";
import { useAction, useApi } from "@/lib/query";
import type { AppNotification, Paged } from "@/lib/types";

type List = Paged<AppNotification> & { unreadCount: number };

/** Bell in the top bar. Opens the shared bottom-sheet Modal on every screen size (not a dropdown from the icon). */
export function NotificationBell({ unreadCount }: { unreadCount: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Unread only: the panel is a to-do list. "View all" keeps the history.
  const query = useApi<List>("/notifications", { unread: true, page: 1, limit: 8 }, { enabled: open });
  const opts = { invalidate: ["/notifications"], silent: true };
  const read = useAction((id: string) => api(`/notifications/${id}/read`, { method: "PATCH" }), opts);
  const readAll = useAction(() => api("/notifications/read-all", { method: "POST" }), opts);

  useEffect(() => setOpen(false), [pathname]);

  const items = query.data?.items ?? [];
  const unread = query.data?.unreadCount ?? unreadCount;
  const title = `Notifications${unread > 0 ? ` (${unread})` : ""}`;

  const markAll = (
    <button type="button" disabled={unread === 0 || readAll.isPending} onClick={() => readAll.mutate(undefined)} className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-medium hover:bg-wash disabled:cursor-not-allowed disabled:opacity-40">
      <CheckCheck className="size-4" /> Mark all read
    </button>
  );

  const list = (
    <div className="divide-y divide-line">
      {query.isLoading && <p className="px-5 py-8 text-center text-sm text-muted">Loading…</p>}
      {!query.isLoading && items.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted">You're all caught up</p>}
      {items.map((n) => {
        const href = notificationTarget(n);
        return (
          // One compact row (about two lines): tapping it marks it read and opens its page, when it has one.
          <button
            key={n.id}
            type="button"
            onClick={() => {
              read.mutate(n.id);
              if (href) { setOpen(false); router.push(href); }
            }}
            className="flex min-h-14 w-full cursor-pointer items-center gap-2 bg-pop-soft/50 px-5 py-2 text-left hover:bg-wash"
          >
            <span className="size-2 shrink-0 rounded-full bg-accent" />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2">
                <span className="truncate text-sm font-medium">{n.title}</span>
                <span className="ml-auto shrink-0 text-xs text-muted">{timeAgo(n.createdAt)}</span>
              </span>
              <span className="block truncate text-sm text-muted">{n.body}</span>
            </span>
            {href && <ArrowUpRight className="size-4 shrink-0 text-muted" />}
          </button>
        );
      })}
    </div>
  );

  const viewAll = (
    <Link href="/notifications" className="inline-flex min-h-10 items-center rounded-lg bg-ink px-4 text-sm font-medium text-paper hover:opacity-90">
      View all
    </Link>
  );

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        className="relative grid size-10 cursor-pointer place-items-center rounded-full hover:bg-wash"
      >
        <Bell className="size-[18px]" />
        {unreadCount > 0 && <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-4 text-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={title} footer={<>{markAll}{viewAll}</>}>
        <div className="-mx-5 -my-4">{list}</div>
      </Modal>
    </div>
  );
}
