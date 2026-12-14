"use client";

import { useEffect, useState } from "react";
import { fetchAiUsage } from "@/src/modules/account/model/account-api";
import type { AiUsageSummary } from "@/src/modules/account/model/ai-usage";

export type AiUsageState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; usage: AiUsageSummary };

/** Loads `GET /ai/usage` once, like the app's FutureBuilder. */
export function useAiUsage(): AiUsageState {
  const [state, setState] = useState<AiUsageState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetchAiUsage()
      .then((usage) => { if (!cancelled) setState({ status: "ready", usage }); })
      .catch(() => { if (!cancelled) setState({ status: "error" }); });
    return () => { cancelled = true; };
  }, []);

  return state;
}
