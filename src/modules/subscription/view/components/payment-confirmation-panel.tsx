"use client";

import type { ConfirmationPhase } from "@/src/modules/subscription/controller/use-payment-confirmation";
import { planById } from "@/src/modules/subscription/model/subscription-plans";
import type { PlanId } from "@/src/modules/subscription/model/subscription-types";
import { StatusHeader } from "@/src/modules/subscription/view/components/status-header";
import { Button, ButtonLink } from "@/src/shared/view/components/cognix-ui";
import { Spinner } from "@/src/shared/view/components/spinner";

/** Shown when AbacatePay sends the user back with `?status=sucesso`, until the webhook unlocks access. */
export function PaymentConfirmationPanel({
  phase,
  planId,
  onRetry,
}: {
  phase: ConfirmationPhase;
  planId: PlanId;
  onRetry: () => void;
}) {
  const planName = planById(planId).name.toLowerCase();

  if (phase === "active") {
    return (
      <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <StatusHeader
            kicker="Pagamento confirmado"
            tag="Ativa"
            tone="active"
            title="Assinatura ativa"
            description={`Seu ${planName} está liberado. Todos os recursos do Cognix já estão disponíveis.`}
          />
          <ButtonLink href="/dashboard" size="md">
            Ir para o início
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (phase === "timeout") {
    return (
      <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
        <StatusHeader
          kicker="Pagamento"
          tag="Em processamento"
          tone="neutral"
          title="Pagamento recebido"
          description="A confirmação da AbacatePay ainda não chegou. Isso pode levar alguns minutos. Seu acesso é liberado automaticamente na conta deste e-mail."
        />
        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="md" onClick={onRetry}>
            Verificar de novo
          </Button>
          <ButtonLink href="/dashboard" variant="outline" size="md">
            Ir para o início
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
      <StatusHeader
        kicker="Pagamento"
        tag="Confirmando"
        tone="neutral"
        title="Pagamento recebido"
        description={`A AbacatePay recebeu o pagamento do ${planName}. Estamos liberando seu acesso, isso leva poucos segundos.`}
      />
      <div role="status" className="mt-6 flex items-center gap-3 text-[15px] text-muted">
        <span className="text-foreground">
          <Spinner size={18} />
        </span>
        Verificando seu acesso…
      </div>
    </div>
  );
}
