"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Bell, Check, CheckCheck } from "lucide-react";
import { api } from "@/lib/api";
import { cn, timeAgo } from "@/lib/format";
import { notificationTarget } from "@/lib/notifications";
import { useAction, useApi } from "@/lib/query";
import type { AppNotification, Paged } from "@/lib/types";

type List = Paged<AppNotification> & { unreadCount: number };

/** Bell in the top bar: opens a panel with the latest notifications instead of leaving the page. */
export function NotificationBell({ unreadCount }: { unreadCount: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const query = useApi<List>("/notifications", { page: 1, limit: 8 }, { enabled: open });
  const opts = { invalidate: ["/notifications"], silent: true };
  const read = useAction((id: string) => api(`/notifications/${id}/read`, { method: "PATCH" }), opts);
  const readAll = useAction(() => api("/notifications/read-all", { method: "POST" }), opts);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const items = query.data?.items ?? [];
  const unread = query.data?.unreadCount ?? unreadCount;

  return (
    <div ref={box} className="sm:relative">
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

      {open && (
        <div role="dialog" aria-label="Notifications" className="fixed inset-x-2 top-14 z-50 flex max-h-[min(32rem,calc(100svh-4.5rem))] flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2">
            <p className="text-sm font-semibold">Notifications{unread > 0 ? ` (${unread})` : ""}</p>
            <button type="button" disabled={unread === 0 || readAll.isPending} onClick={() => readAll.mutate(undefined)} className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-medium hover:bg-wash disabled:cursor-not-allowed disabled:opacity-40">
              <CheckCheck className="size-4" /> Mark all read
            </button>
          </div>

          <div className="min-h-0 flex-1 divide-y divide-line overflow-y-auto overscroll-contain">
            {query.isLoading && <p className="px-4 py-8 text-center text-sm text-muted">Loading…</p>}
            {!query.isLoading && items.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">You're all caught up</p>}
            {items.map((n) => {
              const href = notificationTarget(n);
              return (
                <div key={n.id} className={cn("px-4 py-3", !n.isRead && "bg-pop-soft/50")}>
                  <div className="flex items-start gap-2">
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.isRead ? "bg-transparent" : "bg-accent")} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="line-clamp-3 text-sm text-muted">{n.body}</p>
                      <p className="mt-0.5 text-xs text-muted">{timeAgo(n.createdAt)}</p>
                    </div>
                  </div>
                  {(!n.isRead || href) && (
                    <div className="mt-2 flex flex-wrap justify-end gap-2">
                      {!n.isRead && (
                        <button type="button" disabled={read.isPending} onClick={() => read.mutate(n.id)} className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium hover:bg-wash disabled:opacity-50">
                          <Check className="size-4" /> Mark read
                        </button>
                      )}
                      {href && (
                        <button type="button" onClick={() => { if (!n.isRead) read.mutate(n.id); setOpen(false); router.push(href); }} className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3 text-xs font-medium text-paper hover:opacity-90">
                          Open <ArrowUpRight className="size-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <Link href="/notifications" className="border-t border-line px-4 py-3 text-center text-sm font-medium hover:bg-wash">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
