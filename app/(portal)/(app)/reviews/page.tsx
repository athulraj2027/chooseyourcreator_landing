"use client";

import Link from "next/link";
import { useState } from "react";
import { useTab } from "@/lib/tabs";
import { Star } from "lucide-react";
import { FilterPanel, FilterSelect } from "@/components/app/filters";
import { ReviewCard } from "@/components/app/reviews";
import { Badge, Button, Card, Empty, ErrorBox, Modal, PageHeader, Pagination, QueryState, SelectField, StatusBadge, Switch, Tabs, TextAreaField, TextField } from "@/components/ui";
import { api, fieldErrors } from "@/lib/api";
import { formatDate, humanize } from "@/lib/format";
import { useMeta } from "@/lib/meta";
import { useAction, useApi } from "@/lib/query";
import type { Paged, PendingReview, Review } from "@/lib/types";

const SUB_RATINGS: Record<Review["direction"], [string, string][]> = {
  BRAND_TO_CREATOR: [["quality", "Quality"], ["timeliness", "Timeliness"], ["communication", "Communication"], ["professionalism", "Professionalism"]],
  CREATOR_TO_BRAND: [["briefClarity", "Brief clarity"], ["communication", "Communication"], ["respectfulness", "Respectfulness"], ["paymentFairness", "Payment fairness"]],
};

type Tab = "pending" | "received" | "given";

export default function ReviewsPage() {
  const [tab, setTab] = useState<Tab>(useTab<Tab>(["pending", "received", "given"], "pending"));
  const pending = useApi<Paged<PendingReview>>("/reviews/pending", { limit: 1 });
  return (
    <>
      <PageHeader title="Reviews" subtitle="Reviews stay hidden until both sides have written one, so they're honest." />
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: "pending", label: "To write", count: pending.data?.pagination.total }, { id: "received", label: "Received" }, { id: "given", label: "Given" }]} />
      {tab === "pending" && <Pending />}
      {tab === "received" && <Received />}
      {tab === "given" && <Given />}
    </>
  );
}

function Pending() {
  const [page, setPage] = useState(1);
  const [writing, setWriting] = useState<PendingReview | null>(null);
  const query = useApi<Paged<PendingReview>>("/reviews/pending", { page, limit: 10 });
  return (
    <>
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title="Nothing to review" text="Completed collaborations show up here." icon={<Star className="size-5" />} />}>
        {(d) => (
          <>
            <div className="space-y-3">
              {d.items.map((p) => (
                <Card key={p.agreementId} className="flex flex-wrap items-center gap-3 !p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{p.campaignTitle}</p>
                    <p className="text-xs text-muted">With {p.counterpartName} · {humanize(p.targetPlatform)} · write by {formatDate(p.windowClosesAt)}</p>
                    {p.counterpartSubmitted && <Badge tone="blue" className="mt-1">They've already reviewed you</Badge>}
                  </div>
                  <Button size="sm" onClick={() => setWriting(p)}>Write review</Button>
                </Card>
              ))}
            </div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      {writing && <WriteModal pending={writing} onClose={() => setWriting(null)} />}
    </>
  );
}

function WriteModal({ pending, onClose, existing }: { pending: { agreementId?: string; counterpartName?: string; direction: Review["direction"] }; onClose: () => void; existing?: Review }) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [again, setAgain] = useState(existing?.wouldWorkAgain ?? true);
  const [headline, setHeadline] = useState(existing?.headline ?? "");
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [subs, setSubs] = useState<Record<string, number>>(existing?.subRatings ?? {});
  const save = useAction(
    () => {
      const body = { rating, wouldWorkAgain: again, headline: headline.trim() || undefined, comment: comment.trim() || undefined, subRatings: Object.keys(subs).length ? subs : undefined };
      return existing ? api(`/reviews/${existing.id}`, { method: "PATCH", body }) : api(`/reviews/agreements/${pending.agreementId}`, { method: "POST", body });
    },
    { invalidate: ["/reviews"], success: existing ? "Review updated" : "Review submitted", onSuccess: onClose, silent: true },
  );
  const f = fieldErrors(save.error);
  return (
    <Modal open onClose={onClose} tone="warning" title={existing ? "Edit review" : `Review ${pending.counterpartName ?? ""}`} wide footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={rating < 1} onClick={() => save.mutate(undefined)}>{existing ? "Save" : "Submit"}</Button></>}>
      <div className="space-y-4">
        <div>
          <p className="mb-1 text-xs font-medium">Overall</p>
          <StarPicker value={rating} onChange={setRating} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {SUB_RATINGS[pending.direction].map(([k, label]) => (
            <div key={k}><p className="mb-1 text-xs text-muted">{label}</p><StarPicker small value={subs[k] ?? 0} onChange={(v) => setSubs((s) => ({ ...s, [k]: v }))} /></div>
          ))}
        </div>
        <Switch label="I'd work with them again" checked={again} onChange={setAgain} />
        <TextField label="Headline (optional)" value={headline} onChange={(e) => setHeadline(e.target.value)} error={f.headline} />
        <TextAreaField label="Your experience (optional)" rows={4} value={comment} onChange={(e) => setComment(e.target.value)} error={f.comment} />
        {save.error && !Object.keys(f).length && <ErrorBox error={save.error} />}
      </div>
    </Modal>
  );
}

function StarPicker({ value, onChange, small }: { value: number; onChange: (n: number) => void; small?: boolean }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)} className="cursor-pointer">
          <Star className={`${small ? "size-5" : "size-7"} ${n <= value ? "fill-amber-500 text-amber-500" : "text-line"}`} />
        </button>
      ))}
    </div>
  );
}

const REVIEW_SORTS = [{ value: "newest", label: "Newest" }, { value: "highest", label: "Highest rated" }, { value: "lowest", label: "Lowest rated" }];

/** Rating and sort filter shared by the received and given tabs. */
function ReviewFilters({ rating, sort, onRating, onSort }: { rating: string; sort: string; onRating: (v: string) => void; onSort: (v: string) => void }) {
  return (
    <FilterPanel active={(rating ? 1 : 0) + (sort !== "newest" ? 1 : 0)} onClear={() => { onRating(""); onSort("newest"); }}>
      <div className="grid gap-3 sm:max-w-xl sm:grid-cols-2">
        <FilterSelect label="Rating" icon={<Star className="size-4" />} value={rating} allLabel="Any rating" options={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} star${n === 1 ? "" : "s"}` }))} onChange={onRating} />
        <FilterSelect label="Sort" value={sort} highlight={sort !== "newest"} options={REVIEW_SORTS} onChange={onSort} />
      </div>
    </FilterPanel>
  );
}

function Received() {
  const [page, setPage] = useState(1);
  const [reply, setReply] = useState<Review | null>(null);
  const [flag, setFlag] = useState<Review | null>(null);
  const [rating, setRating] = useState("");
  const [sort, setSort] = useState("newest");
  const query = useApi<Paged<Review> & { waitingCount?: number }>("/reviews/mine/received", { rating, sort, page, limit: 10 }, { keep: true });
  return (
    <>
      <ReviewFilters rating={rating} sort={sort} onRating={(v) => { setRating(v); setPage(1); }} onSort={(v) => { setSort(v); setPage(1); }} />
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title={rating ? "No reviews with this rating" : "No reviews received yet"} icon={<Star className="size-5" />} />}>
        {(d) => (
          <>
            {!!d.waitingCount && <p className="mb-3 text-sm text-muted">{d.waitingCount} more will appear once you've written yours.</p>}
            <div className="space-y-3">
              {d.items.map((r) => (
                <ReviewCard key={r.id} review={r} footer={<div className="flex gap-2 pt-1"><Button size="sm" variant="ghost" onClick={() => setReply(r)}>{r.replyText ? "Edit reply" : "Reply"}</Button><Button size="sm" variant="subtle" onClick={() => setFlag(r)}>Report</Button></div>} />
              ))}
            </div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      {reply && <ReplyModal review={reply} onClose={() => setReply(null)} />}
      {flag && <FlagModal review={flag} onClose={() => setFlag(null)} />}
    </>
  );
}

function ReplyModal({ review, onClose }: { review: Review; onClose: () => void }) {
  const [text, setText] = useState(review.replyText ?? "");
  const save = useAction(() => api(`/reviews/${review.id}/reply`, { method: "POST", body: { replyText: text.trim() } }), { invalidate: ["/reviews"], success: "Reply posted", onSuccess: onClose });
  return (
    <Modal open onClose={onClose} tone="info" title="Reply publicly" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={text.trim().length < 2} onClick={() => save.mutate(undefined)}>Post reply</Button></>}>
      <TextAreaField label="Your reply" rows={4} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
    </Modal>
  );
}

function FlagModal({ review, onClose }: { review: Review; onClose: () => void }) {
  const { options } = useMeta();
  const [reason, setReason] = useState("SPAM");
  const [details, setDetails] = useState("");
  const save = useAction(() => api(`/reviews/${review.id}/flag`, { method: "POST", body: { reason, details: details.trim() || undefined } }), { success: "Thanks — our team will take a look", onSuccess: onClose });
  return (
    <Modal open onClose={onClose} tone="danger" title="Report this review" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate(undefined)}>Report</Button></>}>
      <div className="space-y-4">
        <SelectField label="Why?" value={reason} onChange={(e) => setReason(e.target.value)} options={options("reviewFlagReasons")} />
        <TextAreaField label="Details (optional)" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} hint="At least 5 characters if provided." />
      </div>
    </Modal>
  );
}

function Given() {
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<Review | null>(null);
  const [rating, setRating] = useState("");
  const [sort, setSort] = useState("newest");
  const query = useApi<Paged<Review>>("/reviews/mine/given", { rating, sort, page, limit: 10 }, { keep: true });
  return (
    <>
      <ReviewFilters rating={rating} sort={sort} onRating={(v) => { setRating(v); setPage(1); }} onSort={(v) => { setSort(v); setPage(1); }} />
      <QueryState query={query} isEmpty={(d) => d.items.length === 0} empty={<Empty title={rating ? "No reviews with this rating" : "You haven't written any reviews"} icon={<Star className="size-5" />} />}>
        {(d) => (
          <>
            <div className="space-y-3">
              {d.items.map((r) => (
                <ReviewCard key={r.id} review={r} footer={<div className="flex items-center gap-2 pt-1"><StatusBadge status={r.status} />{r.status === "BLIND_HELD" && <span className="text-xs text-muted">Reveals {formatDate(r.blindRevealAt)}</span>}<Button size="sm" variant="ghost" className="ml-auto" onClick={() => setEdit(r)}>Edit</Button><Link href={`/agreements/${r.agreementId}`} className="text-xs underline">Agreement</Link></div>} />
              ))}
            </div>
            <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onPage={setPage} />
          </>
        )}
      </QueryState>
      {edit && <WriteModal pending={{ direction: edit.direction }} existing={edit} onClose={() => setEdit(null)} />}
    </>
  );
}
