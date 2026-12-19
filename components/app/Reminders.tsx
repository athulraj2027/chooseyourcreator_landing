"use client";

import { useRouter, usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Button, Modal } from "@/components/ui";

/**
 * Every reminder in the app is one modal with the same three choices: Dismiss, Remind me later and Go to the step.
 * Screens and features report what they want to remind about with `useReminderSource`; `RemindersHost` (mounted once
 * in the app shell) shows one at a time, remembers the answers per browser, and never shows a reminder on the page
 * it points to.
 */
export type Reminder = {
  /** Stable id for this thing; the same id with different text counts as new again. */
  id: string;
  title: string;
  text: string;
  href: string;
  cta: string;
  /** Extra content under the title, e.g. who and what the reminder is about. */
  extra?: ReactNode;
};

/** Highest priority first. */
const SOURCES = ["sign", "verify", "social", "attention"] as const;
export type ReminderSource = (typeof SOURCES)[number];

type Store = { items: Partial<Record<ReminderSource, Reminder[]>>; set: (source: ReminderSource, items: Reminder[]) => void };
const Ctx = createContext<Store | null>(null);

export function RemindersProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Store["items"]>({});
  // `set` must keep its identity: it is an effect dependency of every source, so a new one on each change loops forever.
  const set = useCallback<Store["set"]>((source, list) => {
    setItems((s) => {
      const before = s[source] ?? [];
      const same = before.length === list.length && before.every((r, i) => r.id === list[i]?.id && r.text === list[i]?.text);
      return same ? s : { ...s, [source]: list };
    });
  }, []);
  const value = useMemo<Store>(() => ({ items, set }), [items, set]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Reports the reminders a screen has right now (pass an empty list for none). They go away when the screen does. */
export function useReminderSource(source: ReminderSource, reminders: Reminder[]) {
  const ctx = useContext(Ctx);
  const set = ctx?.set;
  const key = reminders.map((r) => `${r.id}\u0000${r.text}`).join("\u0001");
  // The list is rebuilt on every render, so only a change of content should update the store.
  useEffect(() => {
    set?.(source, reminders);
    return () => set?.(source, []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, key, set]);
}

const KEY = "cyc_reminders";
const LATER_MS = 2 * 60 * 60 * 1000;
type Memory = Record<string, { sig: string; dismissed?: boolean; until?: number }>;
function read(): Memory {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Memory;
  } catch {
    return {};
  }
}

export function RemindersHost() {
  const ctx = useContext(Ctx);
  const router = useRouter();
  const pathname = usePathname();
  const [memory, setMemory] = useState<Memory | null>(null);
  useEffect(() => setMemory(read()), []);
  if (!ctx || !memory) return null;

  const now = Date.now();
  const due = SOURCES.flatMap((s) => ctx.items[s] ?? []).filter((r) => {
    if (r.href.split(/[?#]/)[0] === pathname) return false;
    const m = memory[r.id];
    if (!m || m.sig !== r.text) return true;
    return !m.dismissed && (m.until ?? 0) <= now;
  });
  const current = due[0];
  if (!current) return null;

  const remember = (patch: { dismissed?: boolean; until?: number }) => {
    const next = { ...read(), [current.id]: { sig: current.text, ...patch } };
    localStorage.setItem(KEY, JSON.stringify(next));
    setMemory(next);
  };
  const later = () => remember({ until: Date.now() + LATER_MS });

  return (
    <Modal
      open
      tone="warning"
      onClose={later}
      title={current.title}
      footer={
        <>
          <Button variant="ghost" onClick={() => remember({ dismissed: true })}>Dismiss</Button>
          <Button variant="ghost" onClick={later}>Remind me later</Button>
          <Button onClick={() => { later(); router.push(current.href); }}>{current.cta}<ArrowRight className="size-4" /></Button>
        </>
      }
    >
      <div className="space-y-4">
        {current.extra}
        <p className="text-sm text-muted">{current.text}</p>
        {due.length > 1 && <p className="text-xs text-muted">{due.length - 1} more reminder{due.length === 2 ? "" : "s"} after this one.</p>}
      </div>
    </Modal>
  );
}
