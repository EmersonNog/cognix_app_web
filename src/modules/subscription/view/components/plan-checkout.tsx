"use client";

import type { FormEvent } from "react";
import type { CheckoutController } from "@/src/modules/subscription/controller/use-checkout";
import {
  FIRST_MONTH_COUPON_CODE,
  SUBSCRIPTION_PLANS,
  planById,
  planFeatures,
  planPrice,
} from "@/src/modules/subscription/model/subscription-plans";
import { Button, MessageBox, SectionTitle, TextField } from "@/src/shared/view/components/cognix-ui";

/** Plan choice (mirrors the app's plan screen) next to the AbacatePay checkout form. */
export function PlanCheckout({
  checkout,
  trialAvailable,
  activating,
  activateError,
  onActivateTrial,
}: {
  checkout: CheckoutController;
  trialAvailable: boolean;
  activating: boolean;
  activateError: string;
  onActivateTrial: () => void;
}) {
  const plan = planById(checkout.planId);
  const price = planPrice(checkout.planId, checkout.couponApplied);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void checkout.submit();
  }

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
      <div>
        <div role="radiogroup" aria-label="Período do plano" className="grid grid-cols-2 gap-2.5">
          {SUBSCRIPTION_PLANS.map((option) => (
            <PeriodOption
              key={option.id}
              label={option.label}
              caption={option.caption}
              selected={option.id === checkout.planId}
              onSelect={() => checkout.selectPlan(option.id)}
            />
          ))}
        </div>

        <p className="mt-7 text-foreground">
          <span className="text-[20px] font-semibold text-muted">R$ </span>
          <span className="text-[52px] font-bold leading-none tabular-nums">{price.value}</span>
          <span className="text-[16px] text-muted"> {price.suffix}</span>
        </p>
        <p className="mt-2 text-[15px] leading-[1.4] text-muted">{price.note}</p>

        <ul className="mt-5 grid gap-2.5">
          {planFeatures(checkout.planId, checkout.couponApplied).map((feature) => (
            <li key={feature} className="flex items-start gap-3 text-[16px] leading-[1.35] text-foreground">
              <CheckIcon />
              {feature}
            </li>
          ))}
        </ul>

        {trialAvailable && (
          <div className="mt-8 border-t border-border pt-6">
            <p className="text-[17px] font-semibold text-foreground">Experiência Cognix</p>
            <p className="mt-1 text-[15px] leading-[1.45] text-muted">
              Ainda não quer assinar? Ative quando quiser e use todos os recursos por 3 dias, sem cobrança.
            </p>
            {activateError && (
              <div className="mt-4">
                <MessageBox type="error">{activateError}</MessageBox>
              </div>
            )}
            <Button variant="outline" block className="mt-4" loading={activating} onClick={onActivateTrial}>
              Ativar experiência gratuita
            </Button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="border-t border-border pt-7 lg:border-t-0 lg:pt-0">
        <SectionTitle title="Finalizar assinatura" subtitle="Pagamento com cartão, em ambiente seguro da AbacatePay." />

        {checkout.planId === "mensal" &&
          (checkout.introOfferEligible ? (
            <CouponOption checkout={checkout} />
          ) : (
            <p className="mb-6 border-b border-border pb-6 text-[14px] leading-[1.4] text-muted">
              O desconto de primeiro mês já foi usado nesta conta, aqui ou no app. O plano mensal sai por
              R$ 29,90.
            </p>
          ))}

        <div className="grid gap-5">
          <TextField
            label="Nome completo"
            id="subscription-name"
            name="name"
            autoComplete="name"
            value={checkout.name}
            onChange={(event) => checkout.setName(event.target.value)}
            maxLength={120}
            required
          />
          <div className="grid gap-2">
            <p className="text-[14px] font-semibold text-foreground">E-mail de acesso</p>
            <p className="flex h-[54px] items-center truncate rounded-[14px] border border-border bg-surface-low px-4 text-[16px] text-foreground">
              {checkout.email || "Conta sem e-mail"}
            </p>
            <p className="text-[13px] text-muted">
              A assinatura fica ligada a este e-mail, o mesmo da sua conta Cognix.
            </p>
          </div>
          <TextField
            label="CPF"
            id="subscription-cpf"
            name="taxId"
            inputMode="numeric"
            autoComplete="off"
            placeholder="000.000.000-00"
            value={checkout.cpf}
            onChange={(event) => checkout.setCpf(event.target.value)}
            maxLength={14}
            aria-invalid={checkout.cpfInvalid || undefined}
            hint={
              checkout.cpfInvalid ? (
                <span className="text-danger">CPF inválido. Confira os números.</span>
              ) : (
                "A AbacatePay pede o CPF para emitir a cobrança."
              )
            }
            required
          />
        </div>

        {checkout.error && (
          <div className="mt-5">
            <MessageBox type="error">{checkout.error}</MessageBox>
          </div>
        )}

        <Button type="submit" block className="mt-6" loading={checkout.submitting}>
          {plan.cta}
        </Button>
        <p className="mt-3 text-center text-[14px] text-muted">
          {checkout.planId === "mensal"
            ? "Sem fidelidade. Cancele quando quiser, aqui nesta página."
            : "12 meses de acesso completo, com cobrança única no ano."}
        </p>
      </form>
    </div>
  );
}

function PeriodOption({
  label,
  caption,
  selected,
  onSelect,
}: {
  label: string;
  caption: string | null;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex h-[60px] flex-col items-center justify-center rounded-[14px] border-[1.5px] transition ${
        selected
          ? "border-foreground bg-foreground text-background"
          : "border-border text-foreground hover:bg-surface-low"
      }`}
    >
      <span className="text-[17px] font-semibold">{label}</span>
      {caption && (
        <span className={`text-[13px] ${selected ? "text-background/75" : "text-muted"}`}>{caption}</span>
      )}
    </button>
  );
}

function CouponOption({ checkout }: { checkout: CheckoutController }) {
  return (
    <div className="mb-6 border-b border-border pb-6">
      <label className="-my-2.5 flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-semibold text-foreground">
        <input
          type="checkbox"
          id="subscription-use-coupon"
          checked={checkout.useCoupon}
          onChange={(event) => checkout.setUseCoupon(event.target.checked)}
          className="h-5 w-5 shrink-0 accent-[var(--foreground)]"
        />
        Usar cupom do primeiro mês
      </label>
      {checkout.useCoupon && (
        <div className="mt-4">
          <div className="flex items-center justify-between gap-3 rounded-[14px] border border-dashed border-foreground px-4 py-3">
            <span className="text-[18px] font-semibold tracking-[0.08em] text-foreground">
              {FIRST_MONTH_COUPON_CODE}
            </span>
            <Button variant="outline" size="sm" onClick={() => void checkout.copyCoupon()}>
              {checkout.couponCopied ? "Copiado" : "Copiar"}
            </Button>
          </div>
          <p className="mt-2 text-[14px] leading-[1.4] text-muted">
            {checkout.couponCopied
              ? `Cupom copiado. Cole ${FIRST_MONTH_COUPON_CODE} no checkout da AbacatePay para pagar R$ 19,90 no primeiro mês.`
              : `A AbacatePay pede o cupom no checkout: copie ${FIRST_MONTH_COUPON_CODE} e cole lá para pagar R$ 19,90 no primeiro mês. Vale uma vez por CPF e e-mail.`}
          </p>
        </div>
      )}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg className="mt-0.5 shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
