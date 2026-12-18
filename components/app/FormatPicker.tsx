"use client";

import type { ReactNode } from "react";
import { Check, Clapperboard, GalleryHorizontal, Image as ImageIcon, Minus, MessageSquareText, Plus, Radio, Smartphone, Video, Zap } from "lucide-react";
import { FieldError } from "@/components/ui";
import { cn } from "@/lib/format";

export type FormatDef = { value: string; label: string; hint: string; icon: ReactNode };

const ic = "size-4";
const F = {
  Reel: { value: "Reel", label: "Reel", hint: "Short vertical video", icon: <Clapperboard className={ic} /> },
  Video: { value: "Video", label: "Video", hint: "Long-form video", icon: <Video className={ic} /> },
  Short: { value: "Short", label: "Short", hint: "Vertical clip under 60s", icon: <Zap className={ic} /> },
  Post: { value: "Post", label: "Post", hint: "Single photo post", icon: <ImageIcon className={ic} /> },
  Carousel: { value: "Carousel", label: "Carousel", hint: "Swipeable photo set", icon: <GalleryHorizontal className={ic} /> },
  Story: { value: "Story", label: "Story", hint: "24-hour story", icon: <Smartphone className={ic} /> },
  Community: { value: "Community post", label: "Community post", hint: "Text or poll for subscribers", icon: <MessageSquareText className={ic} /> },
  Live: { value: "Live", label: "Live", hint: "Live stream", icon: <Radio className={ic} /> },
} satisfies Record<string, FormatDef>;

/** Deliverable formats that make sense on each platform; anything unknown gets the general set. */
const BY_PLATFORM: Record<string, FormatDef[]> = {
  INSTAGRAM: [F.Reel, F.Post, F.Carousel, F.Story],
  YOUTUBE: [F.Video, F.Short, F.Community, F.Live],
  FACEBOOK: [F.Reel, F.Video, F.Post, F.Story],
};

export const formatsFor = (platform: string): FormatDef[] => BY_PLATFORM[platform] ?? [F.Reel, F.Video, F.Post, F.Story];

/** Everything ticked, one of each: the default for a new platform. */
export const allFormats = (platform: string): Record<string, number> => Object.fromEntries(formatsFor(platform).map((f) => [f.value, 1]));

/**
 * Tickable tiles for the formats a creator will deliver. A ticked tile shows a quantity stepper.
 * `value` maps a format to its quantity; a format that is missing is not ticked.
 */
export function FormatPicker({ platform, value, onChange, error }: { platform: string; value: Record<string, number>; onChange: (next: Record<string, number>) => void; error?: string | undefined }) {
  const formats = formatsFor(platform);
  const count = formats.filter((f) => value[f.value]).length;
  const toggle = (f: FormatDef) => {
    const next = { ...value };
    if (next[f.value]) delete next[f.value];
    else next[f.value] = 1;
    onChange(next);
  };
  const qty = (f: FormatDef, n: number) => onChange({ ...value, [f.value]: Math.min(50, Math.max(1, n)) });

  return (
    <fieldset className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <legend className="text-xs font-medium">Deliverables <span className="ml-0.5 inline-block size-1.5 -translate-y-px rounded-full bg-accent align-middle" role="img" aria-label="required" title="Required" /> <span className="font-normal text-muted">· {count} of {formats.length} selected</span></legend>
        <div className="flex gap-1 text-xs">
          <button type="button" onClick={() => onChange(allFormats(platform))} className="min-h-9 cursor-pointer rounded-md px-2 font-medium hover:bg-wash">Select all</button>
          <button type="button" onClick={() => onChange({})} disabled={count === 0} className="min-h-9 cursor-pointer rounded-md px-2 font-medium text-muted hover:bg-wash disabled:opacity-40">Remove all</button>
        </div>
      </div>
      <p className="text-xs text-muted">Choose what each creator on this platform will deliver. Everything is ticked to start with: tap a tile to remove it (or tick it again to add it back), and use + and − to set how many of each.</p>
      <div className={cn("grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-4", error && "rounded-xl ring-2 ring-accent/30")}>
        {formats.map((f) => {
          const n = value[f.value] ?? 0;
          const on = n > 0;
          return (
            <div key={f.value} className={cn("flex min-h-11 items-center rounded-lg border transition-colors", on ? "border-ink bg-ink text-on-ink" : "border-line bg-surface hover:border-ink/40")}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                aria-label={`${f.label} deliverable`}
                onClick={() => toggle(f)}
                className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg pl-3 pr-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ink/40"
              >
                <span className={cn("shrink-0 [&>svg]:size-4", !on && "text-muted")}>{f.icon}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{f.label}</span>
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border transition-all", on ? "border-on-ink/60 bg-on-ink text-ink" : "border-line text-transparent")}>
                  <Check className="size-3" strokeWidth={3} />
                </span>
              </button>
              {on && (
                <div className="flex shrink-0 items-center pr-1">
                  <button type="button" aria-label={`Fewer ${f.label}`} disabled={n <= 1} onClick={() => qty(f, n - 1)} className="grid size-9 cursor-pointer place-items-center rounded-md hover:bg-on-ink/15 disabled:opacity-30">
                    <Minus className="size-3.5" />
                  </button>
                  <span className="w-5 text-center text-sm font-semibold tabular-nums" aria-live="polite">{n}</span>
                  <button type="button" aria-label={`More ${f.label}`} disabled={n >= 50} onClick={() => qty(f, n + 1)} className="grid size-9 cursor-pointer place-items-center rounded-md hover:bg-on-ink/15 disabled:opacity-30">
                    <Plus className="size-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <FieldError message={error} />
    </fieldset>
  );
}
