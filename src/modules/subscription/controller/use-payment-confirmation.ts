"use client";

import { useEffect, useState } from "react";
import { fetchEntitlements } from "@/src/modules/entitlements/model/entitlements-api";
import { hasActiveSubscription } from "@/src/modules/subscription/model/subscription-plans";

const POLL_INTERVAL_MS = 3_000;
const POLL_LIMIT_MS = 90_000;

export type ConfirmationPhase = "checking" | "active" | "timeout";

export interface PaymentConfirmation {
  phase: ConfirmationPhase;
  retry: () => void;
}

/**
 * After AbacatePay sends the user back (`?status=sucesso`), the webhook may
 * still be on its way: check `/entitlements/current` every 3 s for up to 90 s.
 */
export function usePaymentConfirmation(enabled: boolean): PaymentConfirmation {
  const [phase, setPhase] = useState<ConfirmationPhase>("checking");
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let timer: number | undefined;
    const startedAt = Date.now();

    async function check() {
      try {
        const status = await fetchEntitlements();
        if (cancelled) return;
        if (hasActiveSubscription(status)) {
          setPhase("active");
          return;
        }
      } catch {
        if (cancelled) return;
      }
      if (Date.now() - startedAt + POLL_INTERVAL_MS > POLL_LIMIT_MS) {
        setPhase("timeout");
        return;
      }
      timer = window.setTimeout(check, POLL_INTERVAL_MS);
    }

    void check();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [enabled, round]);

  function retry() {
    setPhase("checking");
    setRound((value) => value + 1);
  }

  return { phase, retry };
}
