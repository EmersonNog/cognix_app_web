"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { abandonOabMock, fetchOabMockHome, isOabOnlyError, startOabMock } from "@/src/modules/oab-mock/model/oab-mock-api";
import type { OabMockHome, OabMockKind } from "@/src/modules/oab-mock/model/oab-mock-types";

/**
 * State of the Simulado OAB home: the one in progress (resume or abandon),
 * the past exams that can be applied whole, the history and the access
 * (subscriber, or the free first one). Starting answers with the new exam;
 * when the free one is used up the server says so and the paywall shows.
 */
export function useOabMockHome() {
  const [data, setData] = useState<OabMockHome | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [paywall, setPaywall] = useState(false);
  const [started, setStarted] = useState(false);
  const [abandoning, setAbandoning] = useState(false);
  const [abandonFailed, setAbandonFailed] = useState(false);
  const requestId = useRef(0);

  const request = useCallback(() => {
    const id = ++requestId.current;
    fetchOabMockHome().then(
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
    return () => {
      requests.current++;
    };
  }, [request]);

  function reload() {
    setLoading(true);
    setError(null);
    request();
  }

  return {
    data,
    loading,
    failed: error != null && data == null,
    /** The server refuses the feature for this student's exam (not OAB). */
    notOab: isOabOnlyError(error),
    starting,
    startError,
    paywall,
    started,
    abandoning,
    abandonFailed,
    reload,
    closePaywall: () => setPaywall(false),
    /** `examLabel` picks the past exam; null for the others. Key of the button is `kind:label`. */
    async start(kind: OabMockKind, examLabel: string | null) {
      if (starting) return;
      setStarting(`${kind}:${examLabel ?? ""}`);
      setStartError(null);
      try {
        await startOabMock(kind, examLabel);
        setStarted(true);
      } catch (err) {
        if (err instanceof ApiError && err.isSubscriptionRequired) {
          setPaywall(true);
        } else if (err instanceof ApiError && err.status === 409 && err.code !== "not_enough_answers") {
          // One at a time: another device started one meanwhile; show it.
          reload();
        } else {
          setStartError(
            err instanceof ApiError && err.userMessage ? err.userMessage : "Não deu para começar o simulado. Tente de novo.",
          );
        }
      } finally {
        setStarting(null);
      }
    },
    async abandon(id: number): Promise<boolean> {
      setAbandoning(true);
      setAbandonFailed(false);
      try {
        await abandonOabMock(id);
        reload();
        return true;
      } catch {
        setAbandonFailed(true);
        return false;
      } finally {
        setAbandoning(false);
      }
    },
  };
}
