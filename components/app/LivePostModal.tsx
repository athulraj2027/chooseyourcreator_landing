"use client";

import { useState } from "react";
import { Check, ImageIcon } from "lucide-react";
import { Button, Empty, LinkButton, Modal, QueryState, TextField } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, humanize } from "@/lib/format";
import { useAction, useApi } from "@/lib/query";

type RecentPost = { externalPostId: string; title: string | null; thumbnailUrl: string | null; publishedAt: string | null; permalink: string };

/**
 * Links the published post to an approved deliverable. The creator picks it from their recent
 * posts; pasting a link stays available for older posts or when the list can't be loaded.
 */
export function LivePostModal({ deliverableId, invalidate, onClose }: { deliverableId: string; invalidate: string[]; onClose: () => void }) {
  const [pasting, setPasting] = useState(false);
  const [picked, setPicked] = useState("");
  const [url, setUrl] = useState("");
  const recent = useApi<{ platform: string; items: RecentPost[] }>(`/analytics/deliverables/${deliverableId}/recent-posts`, undefined, { staleTime: 0 });
  const link = useAction(
    () => api(`/analytics/deliverables/${deliverableId}/live-post`, { method: "POST", body: pasting ? { url: url.trim() } : { externalPostId: picked } }),
    { invalidate, success: "Post is now being tracked", onSuccess: onClose },
  );

  return (
    <Modal open onClose={onClose} title="Add the live post" tone="info" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={link.isPending} disabled={pasting ? !url.trim() : !picked} onClick={() => link.mutate(undefined)}>Start tracking</Button></>}>
      <div className="space-y-3 text-sm">
        {pasting ? (
          <>
            <p className="text-muted">Paste the full link to the published post, from one of your connected accounts. Share and short links don&apos;t work.</p>
            <TextField label="Post URL" type="url" value={url} onChange={(e) => setUrl(e.target.value)} />
          </>
        ) : (
          <>
            <p className="text-muted">Choose the post you published for this work. We&apos;ll track its views and engagement for the brand.</p>
            <QueryState
              query={recent}
              isEmpty={(d) => d.items.length === 0}
              empty={<Empty title="No recent posts found" text="Only posts published after this agreement was made are shown. If you just posted, try again in a few minutes." icon={<ImageIcon className="size-5" />} />}
            >
              {(d) => (
                <ul className="space-y-2" aria-label={`Your recent ${humanize(d.platform)} posts`}>
                  {d.items.map((p) => (
                    <li key={p.externalPostId}>
                      <button type="button" aria-pressed={picked === p.externalPostId} onClick={() => setPicked(p.externalPostId)} className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left ${picked === p.externalPostId ? "border-pop bg-pop-soft" : "border-line"}`}>
                        {p.thumbnailUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- platform CDN hosts vary
                          <img src={p.thumbnailUrl} alt="" className="size-14 shrink-0 rounded-lg bg-wash object-cover" />
                        ) : (
                          <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-wash text-muted"><ImageIcon className="size-5" /></span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 break-words font-medium">{p.title ?? "Untitled post"}</span>
                          {p.publishedAt && <span className="text-xs text-muted">{formatDate(p.publishedAt)}</span>}
                        </span>
                        {picked === p.externalPostId && <Check className="size-4 shrink-0 text-pop" />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </QueryState>
            {recent.error != null && <LinkButton href="/social" size="sm" variant="ghost">Check connected accounts</LinkButton>}
          </>
        )}
        <Button variant="subtle" size="sm" onClick={() => setPasting((v) => !v)}>{pasting ? "Choose from recent posts" : "Paste a link instead"}</Button>
      </div>
    </Modal>
  );
}
