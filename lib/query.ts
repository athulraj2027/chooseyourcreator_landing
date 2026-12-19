"use client";

import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { api, errorMessage, fieldErrors, type ApiOptions } from "./api";
import { useToast } from "@/components/Toast";

type Query = NonNullable<ApiOptions["query"]>;

/** GET `path` with optional query params. The cache key is derived from both, so filters refetch on change. */
export function useApi<T>(
  path: string | null,
  query?: Query,
  options: { enabled?: boolean; refetchInterval?: number | false; keep?: boolean; staleTime?: number } = {},
) {
  return useQuery<T>({
    queryKey: ["api", path, query ?? null],
    queryFn: ({ signal }) => api<T>(path!, { query, signal }),
    enabled: path !== null && options.enabled !== false,
    refetchInterval: options.refetchInterval ?? false,
    placeholderData: options.keep ? keepPreviousData : undefined,
    ...(options.staleTime !== undefined ? { staleTime: options.staleTime } : {}),
  });
}

/**
 * Several GETs of the same shape at once (one per campaign, say). Uses the same cache keys as `useApi`,
 * so `useAction({ invalidate })` refreshes them too. `data[i]` is undefined until request `i` has answered.
 */
export function useApiMany<T>(requests: { path: string; query?: Query }[], enabled = true) {
  return useQueries({
    queries: requests.map((r) => ({
      queryKey: ["api", r.path, r.query ?? null] as QueryKey,
      queryFn: ({ signal }: { signal: AbortSignal }) => api<T>(r.path, { query: r.query, signal }),
      enabled,
    })),
    combine: (results) => ({ data: results.map((r) => r.data as T | undefined), pending: results.some((r) => r.isPending) }),
  });
}

/** Marks every cached GET whose path starts with one of the given prefixes as stale. */
export function useInvalidate() {
  const client = useQueryClient();
  return (...prefixes: string[]) => {
    for (const prefix of prefixes) {
      void client.invalidateQueries({
        predicate: (q) => {
          const key = q.queryKey as QueryKey;
          return key[0] === "api" && typeof key[1] === "string" && key[1].startsWith(prefix);
        },
      });
    }
  };
}

/**
 * A mutation that toasts failures and, on success, refreshes the GET caches under `invalidate`.
 * Pass `success` to toast a message.
 */
export function useAction<TVars, TResult = unknown>(
  run: (vars: TVars) => Promise<TResult>,
  options: { invalidate?: string[]; success?: string | ((r: TResult) => string); onSuccess?: (r: TResult, vars: TVars) => void; silent?: boolean; /** Replaces the toast text for a failure; return undefined to keep the server's message. */ message?: (error: Error) => string | undefined } = {},
) {
  const toast = useToast();
  const invalidate = useInvalidate();
  return useMutation<TResult, Error, TVars>({
    mutationFn: run,
    onSuccess: (result, vars) => {
      if (options.invalidate?.length) invalidate(...options.invalidate);
      if (options.success) toast.success(typeof options.success === "function" ? options.success(result) : options.success);
      options.onSuccess?.(result, vars);
    },
    onError: (error) => {
      // Field validation errors are shown on their fields. Every other failure is a toast.
      const onFields = Object.keys(fieldErrors(error)).length > 0;
      if (!options.silent && !onFields) toast.error(options.message?.(error) ?? errorMessage(error));
    },
  });
}
