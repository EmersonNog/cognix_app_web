"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchOabMockResult } from "@/src/modules/oab-mock/model/oab-mock-api";
import type { OabMockResult } from "@/src/modules/oab-mock/model/oab-mock-types";

/** A delivered simulado with the answer key; 404 (missing, someone else's or not delivered) is `notFound`. */
export function useOabMockResult(mockId: number) {
  const [data, setData] = useState<OabMockResult | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);

  const request = useCallback(() => {
    const id = ++requestId.current;
    fetchOabMockResult(mockId).then(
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
  }, [mockId]);

  useEffect(() => {
    const requests = requestId;
    request();
    return () => {
      requests.current++;
    };
  }, [request]);

  return {
    data,
    loading,
    notFound: error instanceof ApiError && (error.status === 404 || error.status === 409),
    failed: error != null && data == null,
    reload() {
      setLoading(true);
      setError(null);
      request();
    },
  };
}
