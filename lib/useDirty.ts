"use client";

import { useRef } from "react";

/**
 * True once the values differ from what they were on the first render. Use it on edit forms so Save stays disabled
 * (and nothing is sent to the server) until something has actually changed.
 */
export function useDirty(values: unknown) {
  const initial = useRef<string | null>(null);
  const now = JSON.stringify(values);
  if (initial.current === null) initial.current = now;
  return now !== initial.current;
}
