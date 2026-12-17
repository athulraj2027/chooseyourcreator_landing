"use client";

import { useSearchParams } from "next/navigation";

/** The active section of a page, kept in `?tab=` so the sidebar's nested links can drive it. Unknown values fall back. */
export function useTab<T extends string>(ids: readonly T[], fallback: T): T {
  const value = useSearchParams().get("tab") ?? "";
  return (ids as readonly string[]).includes(value) ? (value as T) : fallback;
}
