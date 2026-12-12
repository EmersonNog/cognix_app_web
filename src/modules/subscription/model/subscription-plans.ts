import type { EntitlementStatus } from "@/src/modules/entitlements/model/entitlements-types";
import type { CheckoutReturn, PlanId } from "@/src/modules/subscription/model/subscription-types";

/** First-month discount coupon; AbacatePay asks for it again on its checkout. */
export const FIRST_MONTH_COUPON_CODE = "COGNIX10";

export interface SubscriptionPlan {
  id: PlanId;
  label: string;
  caption: string | null;
  name: string;
  cta: string;
}

export const SUBSCRIPTION_PLANS: readonly SubscriptionPlan[] = [
  { id: "mensal", label: "Mensal", caption: null, name: "Plano mensal", cta: "Assinar plano mensal" },
  { id: "anual", label: "Anual", caption: "2 meses grátis", name: "Plano anual", cta: "Assinar plano anual" },
];

export function planById(id: PlanId): SubscriptionPlan {
  return SUBSCRIPTION_PLANS.find((plan) => plan.id === id) ?? SUBSCRIPTION_PLANS[0];
}

export interface PlanPrice {
  value: string;
  suffix: string;
  note: string;
}

export function planPrice(id: PlanId, withCoupon: boolean): PlanPrice {
  if (id === "anual") {
    return { value: "299,00", suffix: "/ano", note: "Equivale a R$ 24,91/mês, com 2 meses grátis." };
  }
  if (withCoupon) {
    return { value: "19,90", suffix: "/1º mês", note: "Depois, R$ 29,90/mês. Cancele quando quiser." };
  }
  return { value: "29,90", suffix: "/mês", note: "Sem fidelidade. Cancele quando quiser." };
}

export function planFeatures(id: PlanId, withCoupon: boolean): string[] {
  if (id === "anual") {
    return [
      "2 meses grátis no plano anual",
      "Tudo do plano mensal",
      "Professores por voz Nix e Cog: até 2 horas por mês",
      "12 meses de acesso premium",
      "Melhor custo-benefício para uso contínuo",
    ];
  }
  return [
    withCoupon ? "Primeiro mês por R$ 19,90" : "Cancele quando quiser",
    "Professores por voz Nix e Cog: até 2 horas por mês",
    "Plano de estudos inteligente",
    "Temas e recursos premium de redação",
    "Relatórios completos de desempenho",
  ];
}

/** Reads `?plano=` and `?status=sucesso` from the URL AbacatePay sends the user back to. */
export function readCheckoutReturn(search: string): CheckoutReturn {
  const params = new URLSearchParams(search);
  return {
    planId: params.get("plano") === "anual" ? "anual" : "mensal",
    paymentReturned: params.get("status") === "sucesso",
  };
}

export function hasActiveSubscription(status: EntitlementStatus): boolean {
  return status.hasFullAccess && status.accessStatus === "subscription";
}

// AbacatePay plan ids plus the store product ids (Google Play / App Store).
const PLAN_PERIOD: Record<string, PlanId> = {
  mensal: "mensal",
  anual: "anual",
  cognix_premium_monthly: "mensal",
  cognix_premium_annual: "anual",
};

const STORE_PRODUCT_IDS: Record<string, true> = {
  cognix_premium_monthly: true,
  cognix_premium_annual: true,
};

export function planTitle(planId: string | null): string {
  const period = planId ? PLAN_PERIOD[planId] : undefined;
  if (period === "mensal") return "Plano mensal";
  if (period === "anual") return "Plano anual";
  return "Assinatura Cognix";
}

export function billingCycleLabel(planId: string | null): string {
  const period = planId ? PLAN_PERIOD[planId] : undefined;
  if (period === "mensal") return "Cobrança mensal";
  if (period === "anual") return "Cobrança anual";
  return "Plano ativo";
}

export type SubscriptionStore = "google_play" | "apple";

/** Store that manages the subscription, or null for AbacatePay (no `provider`). */
export function subscriptionStore(status: EntitlementStatus): SubscriptionStore | null {
  if (status.subscriptionProvider === "apple") return "apple";
  if (status.subscriptionProvider === "google_play") return "google_play";
  if (status.subscriptionProvider == null && status.subscriptionPlanId && STORE_PRODUCT_IDS[status.subscriptionPlanId]) {
    return "google_play";
  }
  return null;
}

/** dd/mm/aaaa, like the app. */
export function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}
