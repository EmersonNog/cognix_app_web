"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchMentorReports } from "@/src/modules/mentor/model/mentor-api";
import type { MentorReportKind, MentorReportSummary } from "@/src/modules/mentor/model/mentor-types";

type ListResult = { items: MentorReportSummary[]; error: null } | { items: null; error: unknown };

/**
 * The Relatórios list of one kind (the tab). Each tab is loaded once and kept,
 * so switching back does not flash a spinner; the latest request wins.
 */
export function useMentorReports(kind: MentorReportKind) {
  const [results, setResults] = useState<Partial<Record<MentorReportKind, ListResult>>>({});
  const requestId = useRef(0);

  const request = useCallback(() => {
    const id = ++requestId.current;
    fetchMentorReports(kind).then(
      (items) => {
        if (id === requestId.current) setResults((current) => ({ ...current, [kind]: { items, error: null } }));
      },
      (error: unknown) => {
        if (id === requestId.current) setResults((current) => ({ ...current, [kind]: { items: null, error } }));
      },
    );
  }, [kind]);

  useEffect(() => {
    const requests = requestId;
    request();
    return () => {
      requests.current++;
    };
  }, [request]);

  const result = results[kind];
  return {
    items: result?.items ?? null,
    loading: result === undefined,
    locked: result?.error instanceof ApiError && result.error.isSubscriptionRequired,
    failed: result?.error != null,
    reload() {
      setResults((current) => ({ ...current, [kind]: undefined }));
      request();
    },
  };
}
