"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchMentorBehavior } from "@/src/modules/mentor/model/mentor-api";
import type { MentorBehavior } from "@/src/modules/mentor/model/mentor-types";

type BehaviorResult = { data: MentorBehavior; error: null } | { data: null; error: unknown };

/**
 * `/mentor/behavior`, for the Mentoria section and the "Como você estuda"
 * page. Kept apart from `useMentorToday` so it neither delays nor breaks the
 * Mentoria; the latest request wins.
 */
export function useMentorBehavior() {
  const [result, setResult] = useState<BehaviorResult | null>(null);
  const requestId = useRef(0);

  const request = useCallback(() => {
    const id = ++requestId.current;
    fetchMentorBehavior().then(
      (data) => {
        if (id === requestId.current) setResult({ data, error: null });
      },
      (error: unknown) => {
        if (id === requestId.current) setResult({ data: null, error });
      },
    );
  }, []);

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
