"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, CheckCheck, Download, MessageSquare, Paperclip, Send, Trash2 } from "lucide-react";
import { Avatar, Button, Empty, ErrorBox, Loading, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { cn, formatDateTime, timeAgo } from "@/lib/format";
import { useRealtime, useRealtimeEvent } from "@/lib/realtime";
import { useAction, useApi, useInvalidate } from "@/lib/query";
import { uploadFile } from "@/lib/upload";
import type { ChatMessage, Conversation, Paged } from "@/lib/types";

export function Chat({ activeId }: { activeId?: string }) {
  const list = useApi<Paged<Conversation>>("/chat/conversations", { limit: 50 }, { refetchInterval: 30_000 });
  return (
    <div className="card -mx-1 grid h-[calc(100svh-9.5rem)] min-h-[28rem] overflow-hidden !p-0 md:grid-cols-[18rem_1fr] lg:h-[calc(100svh-8rem)]">
      <aside className={cn("flex-col overflow-y-auto border-r border-line", activeId ? "hidden md:flex" : "flex")}>
        <div className="border-b border-line px-4 py-3 text-sm font-semibold">Messages</div>
        {list.isPending ? <Loading variant="rows" /> : list.error ? <div className="p-3"><ErrorBox error={list.error} onRetry={() => void list.refetch()} /></div> : list.data!.items.length === 0 ? (
          <p className="p-5 text-sm text-muted">No conversations yet. Start one from an application or invitation.</p>
        ) : (
          list.data!.items.map((c) => (
            <Link key={c.id} href={`/messages/${c.id}`} className={cn("flex items-center gap-3 border-b border-line px-4 py-3 hover:bg-wash", c.id === activeId && "bg-wash")}>
              <Avatar name={c.counterparty.name} src={c.counterparty.imageUrl} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium">{c.counterparty.name}</p>
                  <span className="shrink-0 text-[11px] text-muted">{timeAgo(c.lastMessage?.createdAt ?? c.createdAt)}</span>
                </div>
                <p className="truncate text-xs text-muted">{c.lastMessage ? c.lastMessage.body || "Attachment" : "No messages yet"}</p>
              </div>
              {c.unreadCount > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[10px] font-semibold leading-5 text-white">{c.unreadCount}</span>}
            </Link>
          ))
        )}
      </aside>
      <section className={cn("min-h-0 flex-col", activeId ? "flex" : "hidden md:flex")}>
        {activeId ? <Thread key={activeId} id={activeId} /> : <div className="grid flex-1 place-items-center p-6"><Empty title="Select a conversation" icon={<MessageSquare className="size-5" />} /></div>}
      </section>
    </div>
  );
}

function Thread({ id }: { id: string }) {
  const { connected, send } = useRealtime();
  const invalidate = useInvalidate();
  const convo = useApi<{ conversation: Conversation }>(`/chat/conversations/${id}`);
  const latest = useApi<{ items: ChatMessage[]; hasMore: boolean }>(`/chat/conversations/${id}/messages`, { limit: 40 }, { refetchInterval: connected ? false : 6000 });
  const [older, setOlder] = useState<ChatMessage[]>([]);
  const [hasMore, setHasMore] = useState<boolean | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const lastTypingSent = useRef(0);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const messages = useMemo(() => {
    const byId = new Map<string, ChatMessage>();
    for (const m of [...older, ...(latest.data?.items ?? [])]) byId.set(m.id, m);
    return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [older, latest.data]);

  const markRead = useAction(() => api(`/chat/conversations/${id}/read`, { method: "POST" }), { silent: true, onSuccess: () => invalidate("/chat/conversations") });
  const markReadMutate = markRead.mutate;
  const newestId = messages.at(-1)?.id;

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [newestId]);
  useEffect(() => {
    if (newestId) markReadMutate(undefined);
  }, [newestId, markReadMutate]);

  useRealtimeEvent("chat:typing", (data) => {
    const d = data as { conversationId?: string; isTyping?: boolean };
    if (d.conversationId !== id) return;
    setTyping(Boolean(d.isTyping));
    clearTimeout(typingTimer.current);
    if (d.isTyping) typingTimer.current = setTimeout(() => setTyping(false), 5000);
  });

  const sendMsg = useAction((v: { body?: string; attachmentUploadId?: string }) => api(`/chat/conversations/${id}/messages`, { method: "POST", body: v }), {
    invalidate: [`/chat/conversations/${id}`, "/chat/conversations"],
  });
  const edit = useAction((v: { messageId: string; body: string }) => api(`/chat/conversations/${id}/messages/${v.messageId}`, { method: "PATCH", body: { body: v.body } }), {
    invalidate: [`/chat/conversations/${id}`],
    onSuccess: () => { setEditing(null); setText(""); setOlder([]); },
  });
  const remove = useAction((messageId: string) => api(`/chat/conversations/${id}/messages/${messageId}`, { method: "DELETE" }), {
    invalidate: [`/chat/conversations/${id}`],
    onSuccess: () => setOlder([]),
  });

  async function loadOlder() {
    const first = messages[0];
    if (!first) return;
    setLoadingOlder(true);
    try {
      const page = await api<{ items: ChatMessage[]; hasMore: boolean }>(`/chat/conversations/${id}/messages`, { query: { before: first.id, limit: 40 } });
      setOlder((o) => [...page.items, ...o]);
      setHasMore(page.hasMore);
    } finally {
      setLoadingOlder(false);
    }
  }

  function submit() {
    const body = text.trim();
    if (!body) return;
    if (editing) return edit.mutate({ messageId: editing.id, body });
    setText("");
    sendMsg.mutate({ body }, { onError: () => setText(body) });
    send("chat:typing", { conversationId: id, isTyping: false });
  }

  function onType(value: string) {
    setText(value);
    const now = Date.now();
    if (connected && now - lastTypingSent.current > 1500) {
      lastTypingSent.current = now;
      send("chat:typing", { conversationId: id, isTyping: true });
    }
  }

  async function attach(file: File) {
    setUploading(true);
    try {
      const upload = await uploadFile(file, "CHAT_ATTACHMENT");
      sendMsg.mutate({ attachmentUploadId: upload.id });
    } catch (e) {
      sendMsg.reset();
      alert(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  if (convo.isPending) return <Loading variant="rows" />;
  if (convo.error) return <div className="p-4"><ErrorBox error={convo.error} /></div>;
  const c = convo.data!.conversation;
  const canMoreOlder = hasMore ?? (latest.data?.hasMore ?? false);

  return (
    <>
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Link href="/messages" aria-label="Back" className="md:hidden"><ArrowLeft className="size-5" /></Link>
        <Avatar name={c.counterparty.name} src={c.counterparty.imageUrl} size={34} />
        <div className="min-w-0">
          <Link href={c.counterparty.role === "BRAND" ? `/brands/${c.counterparty.handle}` : `/creators/${c.counterparty.handle}`} className="block truncate text-sm font-medium hover:underline">{c.counterparty.name}</Link>
          <p className="text-xs text-muted">{typing ? "typing…" : `@${c.counterparty.handle}`}</p>
        </div>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {latest.isPending ? <Loading variant="rows" /> : (
          <>
            {canMoreOlder && <div className="text-center"><Button variant="subtle" size="sm" loading={loadingOlder} onClick={() => void loadOlder()}>Load earlier messages</Button></div>}
            {messages.length === 0 && <p className="py-10 text-center text-sm text-muted">Say hello 👋</p>}
            {messages.map((m) => <Bubble key={m.id} m={m} peerReadAt={c.peerLastReadAt} onEdit={() => { setEditing(m); setText(m.body ?? ""); }} onDelete={() => remove.mutate(m.id)} />)}
          </>
        )}
        <div ref={bottom} />
      </div>

      {c.canSend === false ? (
        <p className="border-t border-line bg-wash px-4 py-3 text-center text-xs text-muted">{c.sendBlockedReason ?? "You can read this conversation but can't send new messages."}</p>
      ) : (
        <form className="border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {editing && <p className="mb-2 flex items-center justify-between text-xs text-muted">Editing a message <button type="button" className="cursor-pointer underline" onClick={() => { setEditing(null); setText(""); }}>Cancel</button></p>}
          <div className="flex items-end gap-2">
            <label className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:bg-wash hover:text-ink" aria-label="Attach a file">
              {uploading ? <Spinner className="size-4" /> : <Paperclip className="size-4" />}
              <input type="file" className="sr-only" disabled={uploading} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void attach(f); }} />
            </label>
            <textarea
              rows={1}
              value={text}
              maxLength={4000}
              onChange={(e) => onType(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
              placeholder="Write a message"
              className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl border border-line bg-surface px-4 py-2.5 text-sm outline-none focus:border-ink"
            />
            <Button type="submit" aria-label="Send" className="!size-10 !rounded-full !p-0" loading={sendMsg.isPending || edit.isPending} disabled={!text.trim()}><Send className="size-4" /></Button>
          </div>
        </form>
      )}
    </>
  );
}

function Bubble({ m, peerReadAt, onEdit, onDelete }: { m: ChatMessage; peerReadAt: string | null; onEdit: () => void; onDelete: () => void }) {
  const read = m.isMine && peerReadAt && m.createdAt <= peerReadAt;
  const a = m.attachment;
  return (
    <div className={cn("group flex", m.isMine ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[80%] rounded-2xl px-3.5 py-2 text-sm", m.isMine ? "rounded-br-md bg-ink text-on-ink" : "rounded-bl-md bg-wash ring-1 ring-line")}>
        {m.isDeleted ? <p className="italic opacity-60">Message deleted</p> : (
          <>
            {a && (a.contentType.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.downloadUrl} alt={a.filename} className="mb-1 max-h-64 rounded-lg" />
            ) : a.contentType.startsWith("audio/") ? (
              <audio controls src={a.downloadUrl} className="mb-1 max-w-full" />
            ) : (
              <a href={a.downloadUrl} target="_blank" rel="noopener noreferrer" className="mb-1 flex items-center gap-2 underline"><Download className="size-4" />{a.filename}</a>
            ))}
            {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
          </>
        )}
        <div className={cn("mt-1 flex items-center justify-end gap-1.5 text-[10px]", m.isMine ? "opacity-70" : "text-muted")}>
          {m.isEdited && !m.isDeleted && <span>edited</span>}
          <span title={formatDateTime(m.createdAt)}>{new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</span>
          {m.isMine && !m.isDeleted && (read ? <CheckCheck className="size-3.5 text-sky-400" /> : m.deliveredAt ? <CheckCheck className="size-3.5" /> : <Check className="size-3.5" />)}
        </div>
        {m.isMine && !m.isDeleted && (
          <div className="mt-1 hidden justify-end gap-3 text-[11px] opacity-80 group-hover:flex">
            {m.type === "TEXT" && <button type="button" className="cursor-pointer underline" onClick={onEdit}>Edit</button>}
            <button type="button" className="inline-flex cursor-pointer items-center gap-1 underline" onClick={onDelete}><Trash2 className="size-3" />Delete</button>
          </div>
        )}
      </div>
    </div>
  );
}
