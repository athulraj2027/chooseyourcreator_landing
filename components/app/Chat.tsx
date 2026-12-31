"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, CheckCheck, Download, FileText, Info, Lock, MessageSquare, Paperclip, Pencil, Send, Trash2, TriangleAlert } from "lucide-react";
import { ChatAgreements } from "@/components/app/ChatAgreements";
import { Avatar, Button, Empty, ErrorBox, Loading, Spinner } from "@/components/ui";
import { api, errorMessage, fieldErrors } from "@/lib/api";
import { useAnswerRequest, useChatRequests, useRequestMessaging } from "@/lib/chat";
import { cn, formatDateTime, timeAgo } from "@/lib/format";
import { useRealtime, useRealtimeEvent } from "@/lib/realtime";
import { useAction, useApi, useInvalidate } from "@/lib/query";
import { uploadFile } from "@/lib/upload";
import type { ChatMessage, ChatRequest, Conversation, Paged } from "@/lib/types";

export function Chat({ activeId }: { activeId?: string }) {
  const list = useApi<Paged<Conversation>>("/chat/conversations", { limit: 50 }, { refetchInterval: 30_000 });
  return (
    <div className="chat-scope grid min-h-0 flex-1 bg-surface md:grid-cols-[20rem_1fr]">
      <aside className={cn("min-h-0 flex-col overflow-y-auto border-r border-line", activeId ? "hidden md:flex" : "flex")}>
        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-pop-soft px-4 py-3.5 text-pop-dark dark:text-ink"><MessageSquare className="size-4" /><span className="text-sm font-semibold">Messages</span></div>
        <Requests />
        {list.isPending ? <Loading variant="rows" /> : list.error ? <div className="p-3"><ErrorBox error={list.error} onRetry={() => void list.refetch()} /></div> : list.data!.items.length === 0 ? (
          <p className="p-5 text-sm text-muted">No conversations yet. Send a message request from an application or invitation; the chat opens once it is approved.</p>
        ) : (
          list.data!.items.map((c) => (
            <Link key={c.id} href={`/messages/${c.id}`} className={cn("flex items-center gap-3 border-b border-line px-4 py-3 hover:bg-wash", c.id === activeId && "bg-pop-soft/70 shadow-[inset_3px_0_0_var(--pop)]")}>
              <Avatar name={c.counterparty.name} src={c.counterparty.imageUrl} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium">{c.counterparty.name}</p>
                  <span className="shrink-0 text-[11px] text-muted">{timeAgo(c.lastMessage?.createdAt ?? c.createdAt)}</span>
                </div>
                <p className={cn("truncate text-xs", c.unreadCount > 0 ? "font-medium text-ink" : "text-muted")}>{c.lastMessage ? c.lastMessage.preview || "Attachment" : "No messages yet"}</p>
              </div>
              {c.unreadCount > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[10px] font-semibold leading-5 text-white">{c.unreadCount}</span>}
            </Link>
          ))
        )}
      </aside>
      <section className={cn("min-h-0 min-w-0 flex-col", activeId ? "flex" : "hidden md:flex")}>
        {activeId ? <Thread key={activeId} id={activeId} /> : <div className="grid flex-1 place-items-center p-6"><Empty title="Select a conversation" icon={<MessageSquare className="size-5" />} /></div>}
      </section>
    </div>
  );
}

/** Message requests waiting on an answer, above the conversations. */
function Requests() {
  const incoming = useChatRequests("incoming");
  const outgoing = useChatRequests("outgoing");
  const router = useRouter();
  const answer = useAnswerRequest(({ conversationId }) => { if (conversationId) router.push(`/messages/${conversationId}`); });
  const items = [...(incoming.data?.items ?? []), ...(outgoing.data?.items ?? [])];
  if (items.length === 0) return null;
  const busy = (r: ChatRequest) => answer.isPending && answer.variables?.id === r.id;
  return (
    <section aria-label="Message requests" className="border-b border-line bg-wash">
      <h2 className="px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted">Message requests</h2>
      {items.map((r) => (
        <div key={r.id} className="space-y-2 px-4 py-3">
          <div className="flex items-center gap-3">
            <Avatar name={r.counterparty.name} src={r.counterparty.imageUrl} />
            <div className="min-w-0 flex-1">
              <Link href={profileHref(r.counterparty)} className="block truncate text-sm font-medium hover:underline">{r.counterparty.name}</Link>
              <p className="text-xs text-muted">{!r.isOpen ? "No longer open" : r.direction === "incoming" ? "Wants to message you" : "Waiting for approval"}</p>
            </div>
          </div>
          {r.direction === "incoming" && (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" disabled={busy(r)} onClick={() => answer.mutate({ id: r.id, decision: "decline" })} className="min-h-10">Decline</Button>
              <Button disabled={!r.isOpen} loading={busy(r)} onClick={() => answer.mutate({ id: r.id, decision: "approve" })} className="min-h-10">Approve</Button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}

function profileHref(c: Conversation["counterparty"]) {
  return c.role === "BRAND" ? `/brands/${c.handle}` : `/creators/${c.handle}`;
}

/** Stands in for the message box while this person cannot send. */
function Blocked({ conversation: c }: { conversation: Conversation }) {
  const ask = useRequestMessaging();
  const answer = useAnswerRequest();
  const canAsk = (c.access === "NOT_REQUESTED" || c.access === "DECLINED_BY_YOU") && c.requestRef;
  const received = c.access === "REQUEST_RECEIVED" && c.requestId;
  const text = received ? `${c.counterparty.name} would like to message you.`
    : canAsk ? "Messaging needs approval before either of you can send."
    : c.access === "REQUEST_SENT" ? "Message request sent. You can write once it is approved."
    : c.access === "REQUEST_DECLINED" ? "Your message request was declined."
    : c.sendBlockedReason ?? "You can read this conversation but can't send new messages.";
  return (
    <div className="space-y-2 border-t border-line bg-wash px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center">
      <p className="text-xs text-muted">{text}</p>
      {received ? (
        <div className="flex justify-center gap-2">
          <Button variant="ghost" className="min-h-10" disabled={answer.isPending} onClick={() => answer.mutate({ id: c.requestId!, decision: "decline" })}>Decline</Button>
          <Button className="min-h-10" loading={answer.isPending} onClick={() => answer.mutate({ id: c.requestId!, decision: "approve" })}>Approve</Button>
        </div>
      ) : canAsk ? (
        <Button className="min-h-10" loading={ask.isPending} onClick={() => ask.mutate(c.requestRef!)}>{c.access === "DECLINED_BY_YOU" ? "Allow messaging" : "Request to message"}</Button>
      ) : null}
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
    silent: true,
  });
  const edit = useAction((v: { messageId: string; body: string }) => api(`/chat/conversations/${id}/messages/${v.messageId}`, { method: "PATCH", body: { body: v.body } }), {
    invalidate: [`/chat/conversations/${id}`],
    onSuccess: () => { setEditing(null); setText(""); setOlder([]); },
    silent: true,
  });
  // The server refuses links (and anything else it dislikes) with a plain message: show it by the composer.
  const sendError = sendMsg.error ?? edit.error;
  const sendErrorText = sendError ? fieldErrors(sendError).body ?? errorMessage(sendError) : null;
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
    if (sendError) { sendMsg.reset(); edit.reset(); }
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
      <div className="flex items-center gap-3 border-b border-line bg-surface px-3 py-2.5 sm:px-4">
        <Link href="/messages" aria-label="Back to conversations" className="grid size-10 place-items-center rounded-full hover:bg-wash md:hidden"><ArrowLeft className="size-5" /></Link>
        <Avatar name={c.counterparty.name} src={c.counterparty.imageUrl} size={34} />
        <div className="min-w-0">
          <Link href={profileHref(c.counterparty)} className="block truncate text-sm font-medium hover:underline">{c.counterparty.name}</Link>
          <p className="text-xs text-muted">{typing ? "typing…" : `@${c.counterparty.handle}`}</p>
        </div>
        <ChatAgreements conversation={c} />
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto bg-backdrop px-3 py-4 sm:px-6">
        <p className="mx-auto mb-3 flex w-fit items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-center text-xs text-muted shadow-sm"><Lock className="size-3.5 shrink-0" />Messages are encrypted</p>
        {latest.isPending ? <Loading variant="rows" /> : (
          <>
            {canMoreOlder && <div className="text-center"><Button variant="subtle" size="sm" loading={loadingOlder} onClick={() => void loadOlder()}>Load earlier messages</Button></div>}
            {messages.length === 0 && <p className="py-10 text-center text-sm text-muted">Say hello 👋</p>}
            {messages.map((m) => m.type === "AGREEMENT" ? <AgreementEntry key={m.id} m={m} name={c.counterparty.name} /> : <Bubble key={m.id} m={m} peerReadAt={c.peerLastReadAt} onEdit={() => { setEditing(m); setText(m.body ?? ""); }} onDelete={() => remove.mutate(m.id)} />)}
          </>
        )}
        <div ref={bottom} />
      </div>

      {c.canSend === false ? (
        <Blocked conversation={c} />
      ) : (
        <>
        {messages.some((m) => m.isMine && !m.isDeleted && Date.now() - new Date(m.createdAt).getTime() < EDIT_WINDOW_MS) && (
          <p className="flex items-center gap-1.5 border-t border-line bg-surface px-3 pt-2 text-xs text-muted sm:px-4"><Info className="size-3.5 shrink-0" />Tip: tap a message you sent in the last 15 minutes to edit it (pencil) or delete it (bin).</p>
        )}
        <form className="border-t border-line bg-surface p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {sendErrorText && <p role="alert" className="mb-2 flex items-center gap-1.5 text-xs text-accent"><TriangleAlert className="size-3.5 shrink-0" />{sendErrorText}</p>}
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
              className="max-h-32 min-h-10 flex-1 resize-none rounded-3xl border border-line bg-wash px-4 py-2.5 text-base outline-none focus:border-pop sm:text-sm"
            />
            <Button type="submit" aria-label="Send" className="!size-10 !rounded-full !border-pop !bg-pop !p-0 !text-white hover:!bg-pop-dark" loading={sendMsg.isPending || edit.isPending} disabled={!text.trim()}><Send className="size-4" /></Button>
          </div>
        </form>
        </>
      )}
    </>
  );
}

/** The backend only lets people change a message for this long after sending it (CHAT_EDIT_WINDOW_MINUTES, 15 by default). */
const EDIT_WINDOW_MS = 15 * 60_000;

/** True while a message can still be edited or deleted; flips to false by itself when the window closes. */
function useWithinEditWindow(createdAt: string) {
  const left = () => new Date(createdAt).getTime() + EDIT_WINDOW_MS - Date.now();
  const [open, setOpen] = useState(() => left() > 0);
  useEffect(() => {
    const ms = left();
    if (ms <= 0) { setOpen(false); return; }
    setOpen(true);
    const t = setTimeout(() => setOpen(false), ms);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createdAt]);
  return open;
}

/** "Draft sent" and "signed": a card in the middle of the thread that opens the agreement. */
function AgreementEntry({ m, name }: { m: ChatMessage; name: string }) {
  // The server writes "Signed the agreement for …"; say who did it in front.
  const text = m.body ?? "Updated the agreement";
  return (
    <div className="flex justify-center py-2">
      <Link href={`/agreements/${m.agreementId}`} className="flex w-full max-w-sm items-center gap-3 rounded-xl border border-line bg-surface p-3 shadow-sm hover:border-pop">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-pop-soft text-pop-dark dark:text-ink"><FileText className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-medium">{m.isMine ? "You" : name} {text.charAt(0).toLowerCase() + text.slice(1)}</span>
          <span className="block text-xs text-muted">{formatDateTime(m.createdAt)} · View agreement</span>
        </span>
      </Link>
    </div>
  );
}

function Bubble({ m, peerReadAt, onEdit, onDelete }: { m: ChatMessage; peerReadAt: string | null; onEdit: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const read = m.isMine && peerReadAt && m.createdAt <= peerReadAt;
  const a = m.attachment;
  const sent = m.isMine && !m.isDeleted;
  const withinWindow = useWithinEditWindow(m.createdAt);
  // Edit and delete only exist for the first minutes after sending, like the server allows.
  const canAct = sent && withinWindow;
  const showActions = canAct && open;
  // Time and ticks sit at the end of the last line, like WhatsApp, so a short message stays a short bubble.
  const meta = (
    <span className={cn("float-right ml-3 mt-1.5 inline-flex items-center gap-1 text-[10.5px] leading-none", m.isMine ? "text-white/75" : "text-muted")}>
      {m.isEdited && !m.isDeleted && <span>edited</span>}
      <span title={formatDateTime(m.createdAt)}>{new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</span>
      {sent && (read ? <CheckCheck className="size-3.5 text-sky-300" /> : m.deliveredAt ? <CheckCheck className="size-3.5" /> : <Check className="size-3.5" />)}
    </span>
  );
  return (
    <div className={cn("group flex", m.isMine ? "justify-end" : "justify-start")}>
      <div className="flex min-w-0 max-w-[88%] items-center gap-1.5 sm:max-w-[72%]">
        {canAct && (
          // Beside the message, never under it. A tap on the bubble opens them on phones; wide screens also show them on hover.
          <div
            role="toolbar"
            aria-label="Message actions"
            className={cn("shrink-0 items-center rounded-full border border-line bg-surface p-0.5 shadow-md", showActions ? "flex" : "hidden sm:group-hover:flex sm:group-focus-within:flex")}
          >
            {m.type === "TEXT" && (
              <button type="button" aria-label="Edit message" title="Edit" className="grid size-10 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-pop-soft hover:text-pop-dark dark:hover:text-ink sm:size-9" onClick={() => { setOpen(false); onEdit(); }}>
                <Pencil className="size-4" />
              </button>
            )}
            <button type="button" aria-label="Delete message" title="Delete" className="grid size-10 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-accent/10 hover:text-accent sm:size-9" onClick={() => { setOpen(false); onDelete(); }}>
              <Trash2 className="size-4" />
            </button>
          </div>
        )}
        <div
          onClick={() => canAct && setOpen((o) => !o)}
          className={cn(
            "w-fit min-w-0 rounded-2xl px-2.5 py-1.5 text-[15px] leading-snug shadow-sm sm:text-sm",
            canAct && "cursor-pointer",
            m.isMine ? "rounded-br-sm bg-pop text-white" : "rounded-bl-sm bg-surface ring-1 ring-line",
          )}
        >
          {m.isDeleted ? <p className="italic opacity-60">Message deleted{meta}</p> : (
            <>
              {a && (a.contentType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.downloadUrl} alt={a.filename} className="mb-1 max-h-64 rounded-lg" />
              ) : a.contentType.startsWith("audio/") ? (
                <audio controls src={a.downloadUrl} className="mb-1 max-w-full" />
              ) : (
                <a href={a.downloadUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="mb-1 flex items-center gap-2 underline"><Download className="size-4" />{a.filename}</a>
              ))}
              {m.body ? <p className="whitespace-pre-wrap break-words">{m.body}{meta}</p> : <div className="flow-root">{meta}</div>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
