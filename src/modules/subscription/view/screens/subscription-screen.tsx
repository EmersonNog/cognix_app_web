"use client";

import { useState } from "react";
import { useCheckout } from "@/src/modules/subscription/controller/use-checkout";
import { usePaymentConfirmation } from "@/src/modules/subscription/controller/use-payment-confirmation";
import { useSubscription } from "@/src/modules/subscription/controller/use-subscription";
import {
  formatDate,
  hasActiveSubscription,
  readCheckoutReturn,
} from "@/src/modules/subscription/model/subscription-plans";
import { PaymentConfirmationPanel } from "@/src/modules/subscription/view/components/payment-confirmation-panel";
import { PlanCheckout } from "@/src/modules/subscription/view/components/plan-checkout";
import { SubscriptionStatus } from "@/src/modules/subscription/view/components/subscription-status";
import { Button, LoadingBlock, MessageBox, PageTitle } from "@/src/shared/view/components/cognix-ui";

export function SubscriptionScreen() {
  // Rendered client-only (see the page client), so the URL is available on first render.
  const [checkoutReturn] = useState(() => readCheckoutReturn(window.location.search));
  const confirmation = usePaymentConfirmation(checkoutReturn.paymentReturned);
  const subscription = useSubscription();
  // Until the status loads the coupon stays off; the form only shows after it.
  const checkout = useCheckout(checkoutReturn.planId, subscription.status?.eligibleForMonthlyIntroOffer ?? false);

  if (checkoutReturn.paymentReturned) {
    return (
      <div>
        <PageTitle title="Assinatura" />
        <PaymentConfirmationPanel
          phase={confirmation.phase}
          planId={checkoutReturn.planId}
          onRetry={confirmation.retry}
        />
      </div>
    );
  }

  const { status } = subscription;

  if (subscription.loading) {
    return (
      <div>
        <PageTitle title="Assinatura" />
        <LoadingBlock label="Verificando seu acesso…" />
      </div>
    );
  }

  if (!status) {
    return (
      <div>
        <PageTitle title="Assinatura" />
        <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <MessageBox type="error">Não foi possível carregar sua assinatura.</MessageBox>
          <Button variant="outline" size="md" className="mt-4" loading={subscription.refreshing} onClick={() => void subscription.refresh()}>
            Tentar de novo
          </Button>
        </div>
      </div>
    );
  }

  if (hasActiveSubscription(status)) {
    return (
      <div>
        <PageTitle title="Assinatura" />
        <SubscriptionStatus
          status={status}
          abacatePay={subscription.abacatePay}
          cancelling={subscription.cancelling}
          cancelError={subscription.cancelError}
          cancelNotice={subscription.cancelNotice}
          onCancel={subscription.cancel}
        />
      </div>
    );
  }

  const trialEnd = status.accessStatus === "trial" ? formatDate(status.trialEndsAt) : null;

  return (
    <div>
      <PageTitle
        title="Escolha seu plano"
        subtitle="Acesso completo: todas as questões, trilhas, análise, plano de estudos e redação com IA."
      />
      {status.accessStatus === "trial" && (
        <div className="mb-7">
          <MessageBox>
            {trialEnd
              ? `Sua Experiência Cognix vai até ${trialEnd}. Assine para continuar com acesso completo depois disso.`
              : "Sua Experiência Cognix está ativa. Assine para continuar com acesso completo depois dela."}
          </MessageBox>
        </div>
      )}
      <PlanCheckout
        checkout={checkout}
        trialAvailable={status.trialAvailable}
        activating={subscription.activating}
        activateError={subscription.activateError}
        onActivateTrial={() => void subscription.activateTrial()}
      />
    </div>
  );
}
