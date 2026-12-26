"use client";

import { ExternalLink } from "lucide-react";
import { SectionTitle } from "@/components/ui";
import { compact, humanize } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { SocialAccount } from "@/lib/types";

/** The accounts a brand chose to connect. Connecting is optional, so nothing is shown when there are none. */
export function BrandSocial({ brandId }: { brandId: string }) {
  const { data } = useApi<{ accounts: SocialAccount[] }>(`/social/brands/${brandId}`);
  if (!data?.accounts.length) return null;
  return (
    <section className="space-y-3">
      <SectionTitle>Social accounts</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2">
        {data.accounts.map((a) => (
          <div key={a.id} className="card flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{humanize(a.platform)}</p>
              <p className="truncate text-xs text-muted">{a.handle ? `@${a.handle.replace(/^@/, "")}` : a.displayName}</p>
            </div>
            {a.followersCount != null && (
              <div className="text-right">
                <p className="h-display text-lg leading-none">{compact(a.followersCount)}</p>
                <p className="mt-1 text-xs text-muted">followers</p>
              </div>
            )}
            {a.profileUrl && (
              <a href={a.profileUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${humanize(a.platform)} profile`} className="grid size-10 shrink-0 place-items-center rounded-lg border border-line text-muted hover:text-ink">
                <ExternalLink className="size-4" />
              </a>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
