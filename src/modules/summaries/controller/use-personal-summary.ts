"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchPersonalSummary } from "@/src/modules/summaries/model/summary-api";
import type { SummaryData } from "@/src/modules/summaries/model/summary-types";

export type PersonalSummaryState =
  | { status: "loading" }
  | { status: "locked" }
  | { status: "error" }
  | { status: "ready"; summary: SummaryData };

/**
 * Loads the personal mind map of a subject. Subscription refusal (403
 * subscription_required) is a separate "locked" state, as in the app.
 */
export function usePersonalSummary(discipline: string, subcategory: string) {
  const [state, setState] = useState<PersonalSummaryState>({ status: "loading" });

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const summary = await fetchPersonalSummary({ discipline, subcategory });
      setState({ status: "ready", summary });
    } catch (error) {
      if (error instanceof ApiError && error.isSubscriptionRequired) {
        setState({ status: "locked" });
      } else {
        setState({ status: "error" });
      }
    }
  }, [discipline, subcategory]);

  useEffect(() => {
    let cancelled = false;
    fetchPersonalSummary({ discipline, subcategory })
      .then((summary) => {
        if (!cancelled) setState({ status: "ready", summary });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.isSubscriptionRequired) {
          setState({ status: "locked" });
        } else {
          setState({ status: "error" });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [discipline, subcategory, load]);

  return { state, reload: load };
}
