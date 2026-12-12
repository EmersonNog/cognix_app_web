export type PlanId = "mensal" | "anual";

/** `GET /payments/abacatepay/subscription/current`; `status` is "none" when there is no subscription. */
export interface AbacatePaySubscription {
  status: string;
  planId?: string | null;
  hasAccess: boolean;
  accessEndsAt: string | null;
  willCancelAtPeriodEnd: boolean;
  canCancel: boolean;
}

/** Body of `POST /payments/abacatepay/subscription`. */
export interface CheckoutRequest {
  planId: PlanId;
  name: string;
  email: string;
  /** CPF digits only. */
  taxId: string;
  couponCode?: string;
  /** Sends the user back to this web app after paying. */
  returnTo: "web";
}

export interface CheckoutResponse {
  checkoutUrl: string;
}

/** `POST /payments/abacatepay/subscription/cancel`. */
export interface CancelSubscriptionResponse {
  status: "cancelled";
  hasAccess: boolean;
  accessEndsAt: string | null;
}

/** What the page read from the URL AbacatePay sent the user back to. */
export interface CheckoutReturn {
  planId: PlanId;
  paymentReturned: boolean;
}
