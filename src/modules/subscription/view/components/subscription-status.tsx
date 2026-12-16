"use client";

import { useState } from "react";
import type { EntitlementStatus } from "@/src/modules/entitlements/model/entitlements-types";
import {
  billingCycleLabel,
  formatDate,
  planTitle,
  subscriptionStore,
  type SubscriptionStore,
} from "@/src/modules/subscription/model/subscription-plans";
import type { AbacatePaySubscription } from "@/src/modules/subscription/model/subscription-types";
import { StatusHeader, StatusRows, type TagTone } from "@/src/modules/subscription/view/components/status-header";
import { Button, MessageBox } from "@/src/shared/view/components/cognix-ui";

interface StatusContent {
  kicker: string;
  title: string;
  tag: string;
  tone: TagTone;
  description: string;
  rows: [string, string][];
}

const STORE_NAME: Record<SubscriptionStore, string> = { apple: "App Store", google_play: "Google Play" };
const BY_STORE: Record<SubscriptionStore, string> = { apple: "pela App Store", google_play: "pelo Google Play" };

function currentPeriodLabel(status: EntitlementStatus): string {
  const end = formatDate(status.subscriptionAccessEndsAt);
  if (!end) return status.subscriptionHasAccess ? "Acesso ativo agora" : "Aguardando confirmação";
  return status.subscriptionHasAccess ? `Disponível até ${end}` : `Previsão até ${end}`;
}

function cancelledAccessLabel(status: EntitlementStatus): string | null {
  const end = formatDate(status.subscriptionAccessEndsAt);
  if (!end) return null;
  return status.subscriptionHasAccess ? `Disponível até ${end}` : `Encerrado em ${end}`;
}

/** Mirrors `_contentFor` in the app's subscription_view.dart for users with subscription access. */
function contentFor(status: EntitlementStatus, store: SubscriptionStore | null): StatusContent {
  const subscriptionStatus = status.subscriptionStatus;

  // Access granted without a subscription record (manual grant by the Cognix team).
  if (!subscriptionStatus || subscriptionStatus === "none") {
    return {
      kicker: "Seu acesso",
      title: "Acesso completo",
      tag: "Ativa",
      tone: "active",
      description: "Todos os recursos premium estão liberados na sua conta.",
      rows: [["Acesso", "Todas as funções liberadas"], ["Cobrança", "Sem cobrança"]],
    };
  }

  const isCancelled = subscriptionStatus === "cancelled";
  if (isCancelled || status.subscriptionWillCancelAtPeriodEnd) {
    const scheduled = status.subscriptionWillCancelAtPeriodEnd && !isCancelled;
    const access = cancelledAccessLabel(status);
    const rows: [string, string][] = access ? [["Acesso", access]] : [];
    rows.push(["Cobrança", scheduled ? "Renovação cancelada" : "Sem novas cobranças"]);
    return {
      kicker: "Seu acesso",
      title: scheduled ? "Cancelamento agendado" : "Assinatura cancelada",
      tag: scheduled ? "Agendado" : "Cancelada",
      tone: scheduled ? "neutral" : "ended",
      description: scheduled
        ? "A renovação foi interrompida, mas o acesso continua até o fim do período."
        : "Não há novas cobranças programadas para este plano.",
      rows,
    };
  }

  const isActive = subscriptionStatus === "active";
  return {
    kicker: "Plano ativo",
    title: planTitle(status.subscriptionPlanId),
    tag: isActive ? "Ativa" : "Em processamento",
    tone: isActive ? "active" : "neutral",
    description: store
      ? `Seu acesso premium está liberado. A assinatura é gerenciada ${BY_STORE[store]}.`
      : "Seu acesso premium está liberado e a cobrança segue o ciclo do plano.",
    rows: [
      ["Ciclo", billingCycleLabel(status.subscriptionPlanId)],
      ["Acesso", currentPeriodLabel(status)],
      [
        "Cobrança",
        store ? STORE_NAME[store] : status.subscriptionCanCancel ? "Renovação ativa" : "Aguardando confirmação",
      ],
    ],
  };
}

export function SubscriptionStatus({
  status,
  abacatePay,
  cancelling,
  cancelError,
  cancelNotice,
  onCancel,
}: {
  status: EntitlementStatus;
  abacatePay: AbacatePaySubscription | null;
  cancelling: boolean;
  cancelError: string;
  cancelNotice: string;
  onCancel: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const store = subscriptionStore(status);
  const content = contentFor(status, store);
  const showsActions =
    Boolean(status.subscriptionStatus) &&
    status.subscriptionStatus !== "none" &&
    status.subscriptionStatus !== "cancelled" &&
    !status.subscriptionWillCancelAtPeriodEnd;
  const canCancel =
    showsActions && store === null && abacatePay?.status === "active" && abacatePay.canCancel;
  const accessEnd = formatDate(abacatePay?.accessEndsAt ?? status.subscriptionAccessEndsAt);

  async function confirmCancel() {
    setConfirming(false);
    await onCancel();
  }

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0">
        <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <StatusHeader
            kicker={content.kicker}
            tag={content.tag}
            tone={content.tone}
            title={content.title}
            description={content.description}
          />
          <StatusRows rows={content.rows} />
        </div>
      </div>

      <aside className="grid gap-4">
        {cancelNotice && <MessageBox type="success">{cancelNotice}</MessageBox>}

        {showsActions && store && (
          <p className="text-[15px] leading-[1.45] text-muted">
            {`Esta assinatura foi feita ${BY_STORE[store]}. Para trocar ou cancelar, use um aparelho com essa conta da loja.`}
          </p>
        )}

        {canCancel && (
          <div className="rounded-[18px] border border-border bg-surface-low p-5">
            <p className="text-[15px] leading-[1.45] text-muted">
              Ao cancelar, as próximas cobranças param. O acesso continua até o fim do período já pago.
            </p>
            {cancelError && (
              <div className="mt-4">
                <MessageBox type="error">{cancelError}</MessageBox>
              </div>
            )}
            <Button
              variant="danger"
              size="md"
              className="mt-4"
              onClick={() => setConfirming(true)}
              disabled={cancelling}
            >
              {cancelling ? "Cancelando…" : "Cancelar assinatura"}
            </Button>
          </div>
        )}
      </aside>

      {confirming && (
        <CancelDialog accessEnd={accessEnd} onBack={() => setConfirming(false)} onConfirm={confirmCancel} />
      )}
    </div>
  );
}

function CancelDialog({
  accessEnd,
  onBack,
  onConfirm,
}: {
  accessEnd: string | null;
  onBack: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={onBack}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cancel-subscription-title"
        className="w-full max-w-md rounded-t-[20px] border border-border bg-background px-5 pb-6 pt-5 sm:mx-4 sm:rounded-[20px]"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="cancel-subscription-title" className="text-[22px] font-semibold text-foreground">
          Cancelar assinatura?
        </h2>
        <p className="mt-2 font-[family-name:var(--font-reading)] text-[16px] leading-[1.5] text-foreground">
          {accessEnd
            ? `As próximas cobranças param. Seu acesso continua até ${accessEnd}.`
            : "As próximas cobranças param. Essa ação não pode ser desfeita."}
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" size="md" onClick={onBack} autoFocus>
            Voltar
          </Button>
          <Button variant="danger" size="md" onClick={onConfirm}>
            Cancelar assinatura
          </Button>
        </div>
      </div>
    </div>
  );
}
