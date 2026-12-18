"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchMentorToday, putMentorCheckin } from "@/src/modules/mentor/model/mentor-api";
import type { MentorMood, MentorToday } from "@/src/modules/mentor/model/mentor-types";

/**
 * State of the Mentoria screen: loads `/mentor/today` once, with loading,
 * error ("Tentar de novo") and locked (no subscription) states. The latest
 * request wins, so a retry never gets overwritten by an older answer. The
 * check-in answers with the whole updated day, which replaces the screen's.
 */
export function useMentorToday() {
  const [data, setData] = useState<MentorToday | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);
  const [savingMood, setSavingMood] = useState<MentorMood | null>(null);
  const [checkinFailed, setCheckinFailed] = useState(false);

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
    savingMood,
    checkinFailed,
    async checkin(mood: MentorMood) {
      if (savingMood) return;
      setSavingMood(mood);
      setCheckinFailed(false);
      // A load still on the way would bring the day before the check-in.
      const id = ++requestId.current;
      try {
        const updated = await putMentorCheckin(mood);
        if (id === requestId.current) setData(updated);
      } catch {
        if (id === requestId.current) setCheckinFailed(true);
      } finally {
        setSavingMood(null);
      }
    },
  };
}
