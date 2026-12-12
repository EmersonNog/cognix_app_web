import { api, ApiError } from "@/src/lib/api-client";
import type {
  AbacatePaySubscription,
  CancelSubscriptionResponse,
  CheckoutRequest,
  CheckoutResponse,
} from "@/src/modules/subscription/model/subscription-types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

const CHECKOUT_FALLBACK_ERROR = "Não foi possível iniciar o checkout. Tente novamente em alguns instantes.";
const CANCEL_FALLBACK_ERROR = "Não foi possível cancelar sua assinatura agora.";

export function fetchCurrentSubscription() {
  return api.get<AbacatePaySubscription>("/payments/abacatepay/subscription/current");
}

export function cancelCurrentSubscription() {
  return api.post<CancelSubscriptionResponse>("/payments/abacatepay/subscription/cancel");
}

export class CheckoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckoutError";
  }
}

/**
 * Creates the AbacatePay checkout and returns its URL. The endpoint needs no
 * login; it is called directly so the API's plain-text `detail` (invalid CPF,
 * coupon already used…) reaches the user.
 */
export async function createCheckout(request: CheckoutRequest): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/payments/abacatepay/subscription`, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(request),
    });
  } catch {
    throw new CheckoutError(CHECKOUT_FALLBACK_ERROR);
  }

  const body: unknown = await response.json().catch(() => null);
  const checkoutUrl = readStringField(body, "checkoutUrl" satisfies keyof CheckoutResponse);
  if (response.ok && checkoutUrl) return checkoutUrl;

  throw new CheckoutError(apiErrorMessage(body) ?? CHECKOUT_FALLBACK_ERROR);
}

function readStringField(value: unknown, key: string): string | null {
  if (typeof value !== "object" || value === null || !(key in value)) return null;
  const field: unknown = Reflect.get(value, key);
  return typeof field === "string" && field.trim() ? field : null;
}

/** FastAPI errors: `{detail: "text"}`, `{detail: {message}}` or `{message}`. */
function apiErrorMessage(body: unknown): string | null {
  const detail: unknown = typeof body === "object" && body !== null && "detail" in body ? body.detail : null;
  return readStringField(body, "detail") ?? readStringField(detail, "message") ?? readStringField(body, "message");
}

export function cancelErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.userMessage) return error.userMessage;
    if (error.status === 404) return "Nenhuma assinatura ativa encontrada.";
    if (error.status === 409) {
      return "Sua assinatura ainda não está pronta para cancelamento. Tente de novo em alguns minutos.";
    }
  }
  return CANCEL_FALLBACK_ERROR;
}
