"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";

type ResourceResult<T> = { data: T; error: null } | { data: null; error: unknown };

/**
 * One read-only Mentoria route, loaded when the screen opens and kept apart
 * from the others so it neither delays nor breaks them; the latest request
 * wins. `fetcher` must be stable (a module-level function).
 */
export function useMentorResource<T>(fetcher: () => Promise<T>) {
  const [result, setResult] = useState<ResourceResult<T> | null>(null);
  const requestId = useRef(0);

  const request = useCallback(() => {
    const id = ++requestId.current;
    fetcher().then(
      (data) => {
        if (id === requestId.current) setResult({ data, error: null });
      },
      (error: unknown) => {
        if (id === requestId.current) setResult({ data: null, error });
      },
    );
  }, [fetcher]);

  useEffect(() => {
    const requests = requestId;
    request();
    // Unmounted: answers still on the way are ignored.
    return () => {
      requests.current++;
    };
  }, [request]);

  return {
    data: result?.data ?? null,
    loading: result === null,
    locked: result?.error instanceof ApiError && result.error.isSubscriptionRequired,
    reload() {
      setResult(null);
      request();
    },
  };
}
