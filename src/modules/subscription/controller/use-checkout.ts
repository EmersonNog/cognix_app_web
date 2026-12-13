"use client";

import { useState } from "react";
import { auth } from "@/src/lib/firebase";
import { cpfDigits, isValidCpf, maskCpf } from "@/src/modules/subscription/model/cpf";
import { CheckoutError, createCheckout } from "@/src/modules/subscription/model/subscription-api";
import { FIRST_MONTH_COUPON_CODE } from "@/src/modules/subscription/model/subscription-plans";
import type { PlanId } from "@/src/modules/subscription/model/subscription-types";

export interface CheckoutController {
  planId: PlanId;
  selectPlan: (planId: PlanId) => void;
  name: string;
  setName: (value: string) => void;
  /** Signed-in account e-mail; the subscription is linked to it. */
  email: string;
  cpf: string;
  setCpf: (value: string) => void;
  /** Complete CPF whose check digits are wrong. */
  cpfInvalid: boolean;
  /**
   * Still entitled to the first-month discount. One per person, shared with
   * the app's Google Play / App Store offer (`eligibleForMonthlyIntroOffer`).
   */
  introOfferEligible: boolean;
  /** First-month coupon chosen (mensal only, while still entitled). */
  couponApplied: boolean;
  useCoupon: boolean;
  setUseCoupon: (value: boolean) => void;
  couponCopied: boolean;
  copyCoupon: () => Promise<void>;
  submitting: boolean;
  error: string;
  submit: () => Promise<void>;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function useCheckout(initialPlanId: PlanId, introOfferEligible: boolean): CheckoutController {
  const user = auth.currentUser;
  const email = user?.email?.trim().toLowerCase() ?? "";
  const [planId, setPlanId] = useState<PlanId>(initialPlanId);
  const [name, setName] = useState(user?.displayName?.trim() ?? "");
  const [cpf, setCpfValue] = useState("");
  const [useCoupon, setUseCouponValue] = useState(true);
  const [couponCopied, setCouponCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const couponApplied = planId === "mensal" && useCoupon && introOfferEligible;
  const cpfInvalid = cpfDigits(cpf).length === 11 && !isValidCpf(cpf);

  function selectPlan(next: PlanId) {
    setPlanId(next);
    setError("");
  }

  function setCpf(value: string) {
    setCpfValue(maskCpf(value));
    setError("");
  }

  function setUseCoupon(value: boolean) {
    setUseCouponValue(value);
    setCouponCopied(false);
    setError("");
  }

  async function copyCoupon() {
    setCouponCopied(await copyText(FIRST_MONTH_COUPON_CODE));
  }

  function validationError(): string {
    if (!email) return "Sua conta não tem e-mail. Entre com uma conta de e-mail para assinar.";
    if (name.trim().length < 2) return "Informe seu nome completo para continuar.";
    if (!isValidCpf(cpf)) return "Informe um CPF válido para continuar.";
    return "";
  }

  async function submit() {
    const invalid = validationError();
    if (invalid) {
      setError(invalid);
      return;
    }

    setSubmitting(true);
    setError("");
    if (couponApplied) setCouponCopied(await copyText(FIRST_MONTH_COUPON_CODE));

    try {
      const checkoutUrl = await createCheckout({
        planId,
        name: name.trim(),
        email,
        taxId: cpfDigits(cpf),
        couponCode: couponApplied ? FIRST_MONTH_COUPON_CODE : undefined,
        returnTo: "web",
      });
      // Keeps the button busy while the browser leaves for AbacatePay.
      window.location.assign(checkoutUrl);
    } catch (err: unknown) {
      setError(
        err instanceof CheckoutError
          ? err.message
          : "Não foi possível iniciar o checkout. Tente novamente em alguns instantes.",
      );
      setSubmitting(false);
    }
  }

  return {
    planId,
    selectPlan,
    name,
    setName: (value) => {
      setName(value);
      setError("");
    },
    email,
    cpf,
    setCpf,
    cpfInvalid,
    introOfferEligible,
    couponApplied,
    useCoupon,
    setUseCoupon,
    couponCopied,
    copyCoupon,
    submitting,
    error,
    submit,
  };
}
