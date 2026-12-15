"use client";

import { useEffect, useState } from "react";
import { fetchIncidence } from "@/src/modules/study-guide/model/study-guide-api";
import type { Incidence } from "@/src/modules/study-guide/model/study-guide-types";

/** "O que mais cai": `incidence` is undefined while loading, null when the call failed. */
export function useIncidence() {
  const [incidence, setIncidence] = useState<Incidence | null | undefined>(undefined);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchIncidence().then(
      (result) => {
        if (!cancelled) setIncidence(result);
      },
      () => {
        if (!cancelled) setIncidence(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return {
    incidence,
    retry: () => {
      setIncidence(undefined);
      setReloadKey((key) => key + 1);
    },
  };
}
