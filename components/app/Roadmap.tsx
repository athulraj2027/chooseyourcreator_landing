"use client";

import { AlertTriangle, Check, X } from "lucide-react";
import type { StepState } from "@/lib/journey";

export type LineStep = { key: string; label: string; state: StepState; sub?: string | undefined; count?: number };

const NODE: Record<StepState, string> = {
  done: "border-emerald-500 bg-emerald-500 text-white",
  current: "border-pop bg-surface text-pop rm-pulse",
  pending: "border-line bg-surface text-muted",
  failed: "border-accent bg-accent text-white",
  warning: "border-amber-500 bg-amber-500 text-white",
};
const FILL: Record<StepState, string> = { done: "bg-emerald-500", current: "bg-pop", failed: "bg-accent", warning: "bg-amber-500", pending: "" };

/** Delay between one stage appearing and the next, so the path draws itself in order. */
const STAGGER_MS = 160;

function Node({ step, index, small }: { step: LineStep; index: number; small?: boolean }) {
  return (
    <span className={`rm-pop relative z-10 flex shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold ${small ? "size-3" : "size-8"} ${NODE[step.state]}`} style={{ animationDelay: `${index * STAGGER_MS}ms` }}>
      {small ? null : step.count !== undefined ? step.count
        : step.state === "done" ? <Check className="size-4" />
        : step.state === "failed" ? <X className="size-4" />
        : step.state === "warning" ? <AlertTriangle className="size-4" />
        : <span className="size-2 rounded-full bg-current" />}
    </span>
  );
}

/** The segment leading into stage `index`. */
function Segment({ step, index, className }: { step: LineStep; index: number; className: string }) {
  return (
    <span aria-hidden className={`absolute overflow-hidden rounded-full bg-line ${className}`}>
      {step.state !== "pending" && <span className={`rm-grow block size-full ${FILL[step.state]}`} style={{ animationDelay: `${Math.max(0, index - 1) * STAGGER_MS}ms` }} />}
    </span>
  );
}

/** Dots only, for a closed card. */
export function MiniLine({ steps }: { steps: LineStep[] }) {
  return (
    <ol className="flex w-full items-center" aria-label={steps.map((s) => `${s.label}: ${s.state}`).join(", ")}>
      {steps.map((s, i) => (
        <li key={`${s.key}-${s.state}`} className={`relative flex items-center justify-end ${i > 0 ? "flex-1" : ""}`}>
          {i > 0 && <Segment step={s} index={i} className="rm-x inset-x-0 top-1/2 h-[3px] -translate-y-1/2" />}
          <Node step={s} index={i} small />
        </li>
      ))}
    </ol>
  );
}

/** The labelled path: downwards on phones, across on wider screens. */
export function StageLine({ steps }: { steps: LineStep[] }) {
  return (
    <ol className="flex flex-col sm:flex-row sm:overflow-x-auto sm:py-2">
      {steps.map((s, i) => (
        <li key={`${s.key}-${s.state}`} className="relative flex min-w-0 flex-1 items-start gap-3 pb-5 last:pb-0 sm:min-w-[4.75rem] sm:flex-col sm:items-center sm:gap-2 sm:pb-0 sm:text-center">
          {i > 0 && <Segment step={s} index={i} className="rm-x top-[14px] right-1/2 hidden h-1 w-full sm:block" />}
          {i < steps.length - 1 && <Segment step={steps[i + 1]!} index={i + 1} className="rm-y top-8 bottom-0 left-[14px] w-1 sm:hidden" />}
          <Node step={s} index={i} />
          <span className="rm-fade min-w-0 sm:px-0.5" style={{ animationDelay: `${i * STAGGER_MS}ms` }}>
            <span className={`block text-xs font-medium leading-tight ${s.state === "pending" ? "text-muted" : ""}`}>{s.label}</span>
            {s.sub && <span className="block text-[11px] leading-tight text-muted">{s.sub}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
