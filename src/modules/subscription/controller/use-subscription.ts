"use client";

import { useEffect, useState } from "react";
import { useEntitlements } from "@/src/modules/entitlements/controller/use-entitlements";
import { fetchEntitlements } from "@/src/modules/entitlements/model/entitlements-api";
import type { EntitlementStatus } from "@/src/modules/entitlements/model/entitlements-types";
import {
  cancelCurrentSubscription,
  cancelErrorMessage,
  fetchCurrentSubscription,
} from "@/src/modules/subscription/model/subscription-api";
import type { AbacatePaySubscription } from "@/src/modules/subscription/model/subscription-types";

export interface SubscriptionController {
  status: EntitlementStatus | null;
  /** AbacatePay record; null when it could not be loaded. */
  abacatePay: AbacatePaySubscription | null;
  loading: boolean;
  refreshing: boolean;
  refresh: () => Promise<void>;
  activating: boolean;
  activateError: string;
  activateTrial: () => Promise<void>;
  cancelling: boolean;
  cancelError: string;
  cancelNotice: string;
  cancel: () => Promise<void>;
}

/** Access status (`/entitlements/current`) plus the AbacatePay subscription, with cancel and trial actions. */
export function useSubscription(): SubscriptionController {
  const entitlements = useEntitlements();
  const [refreshed, setRefreshed] = useState<EntitlementStatus | null>(null);
  const [abacatePay, setAbacatePay] = useState<AbacatePaySubscription | null>(null);
  const [abacatePayLoading, setAbacatePayLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [cancelNotice, setCancelNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchCurrentSubscription()
      .then((subscription) => { if (!cancelled) setAbacatePay(subscription); })
      .catch(() => { /* Optional detail: without it the cancel action stays hidden. */ })
      .finally(() => { if (!cancelled) setAbacatePayLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function refresh() {
    setRefreshing(true);
    try {
      const [status, subscription] = await Promise.all([
        fetchEntitlements(),
        fetchCurrentSubscription().catch(() => null),
      ]);
      setRefreshed(status);
      setAbacatePay(subscription);
    } catch {
      // Keeps what is on screen; the user can try again.
    } finally {
      setRefreshing(false);
    }
  }

  async function cancel() {
    setCancelling(true);
    setCancelError("");
    setCancelNotice("");
    try {
      await cancelCurrentSubscription();
      setCancelNotice("Assinatura cancelada. Seu acesso segue até o fim do período.");
      await refresh();
    } catch (error: unknown) {
      setCancelError(cancelErrorMessage(error));
    } finally {
      setCancelling(false);
    }
  }

  const status = refreshed ?? entitlements.status;

  return {
    status,
    abacatePay,
    loading: entitlements.loading || abacatePayLoading,
    refreshing,
    refresh,
    activating: entitlements.activating,
    activateError: entitlements.status && entitlements.error ? "Não foi possível ativar agora. Tente de novo." : "",
    activateTrial: entitlements.activate,
    cancelling,
    cancelError,
    cancelNotice,
    cancel,
  };
}
