"use client";

import { Star } from "lucide-react";
import { Card, Empty, QueryState, SectionTitle } from "@/components/ui";
import { formatDate, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { Paged, Review, ReviewStats } from "@/lib/types";

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} style={{ width: size, height: size }} className={n <= Math.round(value) ? "fill-amber-500 text-amber-500" : "text-line"} />
      ))}
    </span>
  );
}

/** Public rating summary and published reviews of a creator or a brand (by profile id). */
export function PublicReviews({ kind, id }: { kind: "creators" | "brands"; id: string }) {
  const stats = useApi<{ stats: ReviewStats }>(`/reviews/stats/${kind}/${id}`);
  const list = useApi<Paged<Review>>(`/reviews/${kind}/${id}`, { limit: 10 });
  const s = stats.data?.stats;
  return (
    <section>
      <SectionTitle>Reviews</SectionTitle>
      {s && s.totalReviews > 0 && (
        <Card className="mb-4 flex flex-wrap items-center gap-6">
          <div>
            <p className="h-display text-4xl">{s.averageRating.toFixed(1)}</p>
            <Stars value={s.averageRating} />
            <p className="mt-1 text-xs text-muted">{s.totalReviews} reviews · {Math.round(s.wouldWorkAgainPct)}% would work again</p>
          </div>
          <div className="min-w-48 flex-1 space-y-1">
            {[5, 4, 3, 2, 1].map((n) => {
              const count = s.ratingCounts[String(n)] ?? 0;
              return (
                <div key={n} className="flex items-center gap-2 text-xs">
                  <span className="w-3">{n}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full bg-amber-500" style={{ width: `${s.totalReviews ? (count / s.totalReviews) * 100 : 0}%` }} /></span>
                  <span className="w-6 text-right text-muted">{count}</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}
      <QueryState query={list} isEmpty={(d) => d.items.length === 0} empty={<Empty title="No reviews yet" text="Reviews appear after a collaboration is completed." />}>
        {(d) => (
          <div className="space-y-3">{d.items.map((r) => <ReviewCard key={r.id} review={r} />)}</div>
        )}
      </QueryState>
    </section>
  );
}

export function ReviewCard({ review: r, footer }: { review: Review; footer?: React.ReactNode }) {
  return (
    <Card className="space-y-2 !p-4">
      <div className="flex items-center justify-between gap-2">
        <Stars value={r.rating} />
        <span className="text-xs text-muted">{formatDate(r.publishedAt ?? r.createdAt)}</span>
      </div>
      {r.headline && <p className="font-medium">{r.headline}</p>}
      {r.comment && <p className="text-sm text-muted">{r.comment}</p>}
      {r.tags.length > 0 && <p className="text-xs text-muted">{r.tags.map(humanize).join(" · ")}</p>}
      {r.replyText && <p className="rounded-lg bg-wash p-3 text-sm"><span className="text-xs text-muted">Reply: </span>{r.replyText}</p>}
      {footer}
    </Card>
  );
}
