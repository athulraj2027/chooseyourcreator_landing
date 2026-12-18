"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Stops people losing a half-filled form by accident: the phone's back button, the browser's back/forward,
 * links inside the app, and closing or refreshing the tab. While `dirty` is true each of those is held back and
 * `pending` becomes true, so the page can show a "Leave without saving?" modal. `stay` closes it, `leave` goes on.
 * Call `allowLeave()` before leaving on purpose (e.g. after a successful save).
 */
export function useLeaveGuard(dirty: boolean) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const target = useRef<{ kind: "back" } | { kind: "href"; href: string } | null>(null);
  const allowed = useRef(false);
  const pushed = useRef(false);

  // Closing or refreshing the tab.
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (allowed.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [dirty]);

  // The back button: add one history entry on top, so "back" lands on the page itself and can be caught.
  useEffect(() => {
    if (!dirty) return;
    if (!pushed.current) {
      window.history.pushState({ leaveGuard: true }, "", window.location.href);
      pushed.current = true;
    }
    const onPop = () => {
      if (allowed.current) return;
      pushed.current = false; // the extra entry is gone; re-add it if the person stays
      target.current = { kind: "back" };
      setPending(true);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [dirty]);

  // Links inside the app (sidebar, header, Back button links).
  useEffect(() => {
    if (!dirty) return;
    const onClick = (e: MouseEvent) => {
      if (allowed.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return;
      e.preventDefault();
      e.stopPropagation();
      target.current = { kind: "href", href: url.pathname + url.search + url.hash };
      setPending(true);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [dirty]);

  const stay = useCallback(() => {
    setPending(false);
    if (target.current?.kind === "back" && !pushed.current) {
      window.history.pushState({ leaveGuard: true }, "", window.location.href);
      pushed.current = true;
    }
    target.current = null;
  }, []);

  const leave = useCallback(() => {
    allowed.current = true;
    setPending(false);
    const t = target.current;
    target.current = null;
    if (t?.kind === "href") router.push(t.href);
    else window.history.back(); // the entry we added is already gone, so this goes to the previous page
  }, [router]);

  const allowLeave = useCallback(() => {
    allowed.current = true;
  }, []);

  return { pending, stay, leave, allowLeave };
}
