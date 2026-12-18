"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, Info, XCircle } from "lucide-react";
import { haptic } from "@/lib/haptics";

type Item = { id: number; tone: "success" | "error" | "info"; text: string };
type Api = { success: (t: string) => void; error: (t: string) => void; info: (t: string) => void };

const Ctx = createContext<Api | null>(null);
let counter = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);

  const push = useCallback((tone: Item["tone"], text: string) => {
    const id = ++counter;
    if (tone === "success") haptic("success");
    else if (tone === "error") haptic("warning");
    setItems((list) => [...list.slice(-3), { id, tone, text }]);
    setTimeout(() => setItems((list) => list.filter((i) => i.id !== id)), tone === "error" ? 6000 : 3800);
  }, []);

  const api = useMemo<Api>(
    () => ({ success: (t) => push("success", t), error: (t) => push("error", t), info: (t) => push("info", t) }),
    [push],
  );

  return (
    <Ctx.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(0.75rem+env(safe-area-inset-top))] z-[200] flex flex-col items-center gap-2 px-3">
        {items.map((item) => {
          const Icon = item.tone === "success" ? CheckCircle2 : item.tone === "error" ? XCircle : Info;
          return (
            <div
              key={item.id}
              role={item.tone === "error" ? "alert" : "status"}
              className="pop pointer-events-auto flex max-w-md items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-sm shadow-lg"
            >
              <Icon className={`mt-0.5 size-4 shrink-0 ${item.tone === "success" ? "text-green-600" : item.tone === "error" ? "text-accent" : "text-pop"}`} />
              <span>{item.text}</span>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
