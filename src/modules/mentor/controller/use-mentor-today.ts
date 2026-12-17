"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchMentorToday } from "@/src/modules/mentor/model/mentor-api";
import type { MentorToday } from "@/src/modules/mentor/model/mentor-types";

/**
 * State of the Mentoria screen: loads `/mentor/today` once, with loading,
 * error ("Tentar de novo") and locked (no subscription) states. The latest
 * request wins, so a retry never gets overwritten by an older answer.
 */
export function useMentorToday() {
  const [data, setData] = useState<MentorToday | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);

  const request = useCallback(() => {
    const id = ++requestId.current;
    fetchMentorToday().then(
      (result) => {
        if (id !== requestId.current) return;
        setData(result);
        setError(null);
        setLoading(false);
      },
      (err: unknown) => {
        if (id !== requestId.current) return;
        setError(err);
        setLoading(false);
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
    data,
    loading,
    locked: error instanceof ApiError && error.isSubscriptionRequired,
    failed: error != null && data == null,
    reload() {
      setLoading(true);
      setError(null);
      request();
    },
  };
}
