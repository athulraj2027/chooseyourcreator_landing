"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useAction, useApi } from "./query";
import type { ChatAccessItem, ChatRef, ChatRequest, Paged } from "./types";

type Waiting = { ref: ChatRef; resolve: (item: ChatAccessItem | null) => void; reject: (error: unknown) => void };
let queue: Waiting[] = [];
const BATCH = 50;

/** A list shows one button per row, so lookups made in the same tick go out as one request. */
function loadAccess(ref: ChatRef) {
  return new Promise<ChatAccessItem | null>((resolve, reject) => {
    queue.push({ ref, resolve, reject });
    if (queue.length === 1) setTimeout(flush, 0);
  });
}

async function flush() {
  const all = queue;
  queue = [];
  for (let i = 0; i < all.length; i += BATCH) {
    const batch = all.slice(i, i + BATCH);
    const applicationIds = batch.flatMap((w) => ("applicationId" in w.ref ? [w.ref.applicationId] : []));
    const invitationIds = batch.flatMap((w) => ("invitationId" in w.ref ? [w.ref.invitationId] : []));
    try {
      const { items } = await api<{ items: ChatAccessItem[] }>("/chat/access", {
        query: { applicationIds: applicationIds.join(",") || undefined, invitationIds: invitationIds.join(",") || undefined },
      });
      for (const w of batch) {
        w.resolve(items.find((item) => ("applicationId" in w.ref ? item.applicationId === w.ref.applicationId : item.invitationId === w.ref.invitationId)) ?? null);
      }
    } catch (error) {
      batch.forEach((w) => w.reject(error));
    }
  }
}

export function useChatAccess(ref: ChatRef) {
  return useQuery({
    // Under "/chat" so sending, approving and live `chat:` events refresh it.
    queryKey: ["api", "/chat/access", ref],
    queryFn: () => loadAccess(ref),
    refetchInterval: 60_000,
  });
}

export function useChatRequests(direction: "incoming" | "outgoing", enabled = true) {
  return useApi<Paged<ChatRequest>>("/chat/requests", { direction, limit: 50 }, { enabled, refetchInterval: 60_000 });
}

export function useRequestMessaging() {
  return useAction((ref: ChatRef) => api<{ request: ChatRequest }>("/chat/requests", { method: "POST", body: ref }), {
    invalidate: ["/chat"],
    success: ({ request }) => (request.status === "APPROVED" ? "You can message each other now" : "Message request sent"),
  });
}

export function useAnswerRequest(onSuccess?: (answer: { decision: "approve" | "decline"; conversationId?: string }) => void) {
  return useAction(
    async ({ id, decision }: { id: string; decision: "approve" | "decline" }) => {
      const result = await api<{ conversationId?: string }>(`/chat/requests/${id}/${decision}`, { method: "POST" });
      return { decision, ...(result.conversationId ? { conversationId: result.conversationId } : {}) };
    },
    { invalidate: ["/chat", "/notifications"], ...(onSuccess ? { onSuccess } : {}) },
  );
}
