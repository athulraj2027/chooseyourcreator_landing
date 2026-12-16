"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { API_URL, getTokens, refreshSession } from "./api";
import { useAuth } from "./auth";
import { useInvalidate } from "./query";
import { useToast } from "@/components/Toast";

type Handler = (data: unknown) => void;
type RealtimeContext = {
  connected: boolean;
  subscribe: (event: string, handler: Handler) => () => void;
  send: (event: string, data: unknown) => void;
};

const Ctx = createContext<RealtimeContext>({ connected: false, subscribe: () => () => undefined, send: () => undefined });

/**
 * One WebSocket for the whole app. Pushes keep the notification badge and chat threads fresh;
 * every screen still works over plain REST if the socket is down (chat polls while disconnected).
 */
export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [connected, setConnected] = useState(false);
  const socket = useRef<WebSocket | null>(null);
  const handlers = useRef(new Map<string, Set<Handler>>());
  const invalidateRef = useRef(invalidate);
  const toastRef = useRef(toast);
  invalidateRef.current = invalidate;
  toastRef.current = toast;

  useEffect(() => {
    if (status !== "authed") return;
    let closed = false;
    let retry = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      const token = getTokens()?.accessToken;
      if (!token || closed) return;
      const ws = new WebSocket(`${API_URL.replace(/^http/, "ws")}/ws`, ["bearer", token]);
      socket.current = ws;

      ws.onopen = () => {
        retry = 0;
        setConnected(true);
      };
      ws.onmessage = (message) => {
        let frame: { event?: string; data?: unknown };
        try {
          frame = JSON.parse(String(message.data));
        } catch {
          return;
        }
        if (!frame.event) return;
        if (frame.event === "notification:new") {
          invalidateRef.current("/notifications");
          const n = (frame.data as { notification?: { title?: string } } | undefined)?.notification ?? (frame.data as { title?: string } | undefined);
          if (n?.title) toastRef.current.info(n.title);
        }
        if (frame.event.startsWith("chat:")) invalidateRef.current("/chat");
        handlers.current.get(frame.event)?.forEach((h) => h(frame.data));
      };
      ws.onclose = async (event) => {
        setConnected(false);
        socket.current = null;
        if (closed) return;
        // 4401: the access token this socket was opened with expired. Get a fresh one first.
        if (event.code === 4401) await refreshSession();
        timer = setTimeout(connect, Math.min(15000, 1000 * 2 ** retry++));
      };
      ws.onerror = () => ws.close();
    };

    connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      socket.current?.close();
      setConnected(false);
    };
  }, [status]);

  const subscribe = useCallback((event: string, handler: Handler) => {
    let set = handlers.current.get(event);
    if (!set) handlers.current.set(event, (set = new Set()));
    set.add(handler);
    return () => {
      set.delete(handler);
    };
  }, []);

  const send = useCallback((event: string, data: unknown) => {
    const ws = socket.current;
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ event, data }));
  }, []);

  const value = useMemo(() => ({ connected, subscribe, send }), [connected, subscribe, send]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRealtime() {
  return useContext(Ctx);
}

/** Runs `handler` for each pushed frame of `event` while the component is mounted. */
export function useRealtimeEvent(event: string, handler: Handler) {
  const { subscribe } = useRealtime();
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => subscribe(event, (data) => ref.current(data)), [subscribe, event]);
}
