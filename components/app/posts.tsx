"use client";

import { useState, useSyncExternalStore } from "react";
import { Image as ImageIcon } from "lucide-react";
import { cn, formatDateTime } from "@/lib/format";
import type { TrackedPost } from "@/lib/types";

/** A tracked post's preview image. Platform image links can expire, so a failed load shows a placeholder. */
export function PostThumb({ src, className, fit = "cover" }: { src: string | null; className?: string; fit?: "cover" | "contain" }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) {
    return (
      <span className={cn("grid place-items-center rounded-lg bg-wash text-muted", className)}>
        <ImageIcon className="size-5" aria-label="No preview" />
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- platform CDN hosts vary
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(src)} className={cn("rounded-lg bg-wash", fit === "cover" ? "object-cover" : "object-contain", className)} />;
}

const everyHalfMinute = (tick: () => void) => {
  const id = setInterval(tick, 30_000);
  return () => clearInterval(id);
};

/** "Next update in 45 min", kept current while the page is open. */
export function NextUpdate({ post }: { post: TrackedPost }) {
  // Whole minutes left; -1 when nothing is scheduled.
  const minutes = useSyncExternalStore(
    everyHalfMinute,
    () => (post.nextUpdateAt ? Math.max(0, Math.ceil((new Date(post.nextUpdateAt).getTime() - Date.now()) / 60_000)) : -1),
    () => -1,
  );
  if (post.status === "PAUSED_AUTH") return <>Updates paused until the account is reconnected</>;
  if (post.status !== "ACTIVE") return <>No more updates</>;
  if (minutes < 0) return null;
  if (minutes === 0) return <>Updating shortly</>;
  const hours = Math.floor(minutes / 60);
  if (hours >= 24) return <>Next update on {formatDateTime(post.nextUpdateAt)}</>;
  return <>Next update in {hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`}</>;
}
