import { ApiError, api } from "@/src/lib/api-client";
import { isJsonObject } from "@/src/lib/json";
import type {
  ExplanationFormat,
  ExplanationLevel,
  ExplanationVariant,
  QuestionExplanation,
} from "@/src/modules/question-explanation/model/question-explanation-types";

/** The first explanation of a question is written and checked before it is sent: about 30 s, more on a bad day. */
const EXPLANATION_TIMEOUT_MS = 90_000;

const LEVELS: readonly ExplanationLevel[] = ["base", "intermediario", "avancado"];
const FORMATS: readonly ExplanationFormat[] = ["direta", "passo_a_passo", "exemplo"];

/** `POST /questions/{id}/explanation`; without a variant the API picks the student's level and preferred format. */
export async function fetchQuestionExplanation(
  questionId: number,
  variant: ExplanationVariant | null,
): Promise<QuestionExplanation> {
  const payload = await api.post<unknown>(
    `/questions/${questionId}/explanation`,
    variant ? { level: variant.level, format: variant.format } : {},
    { signal: AbortSignal.timeout(EXPLANATION_TIMEOUT_MS) },
  );
  const explanation = parseQuestionExplanation(payload);
  if (!explanation) throw new Error("Invalid question explanation");
  return explanation;
}

/** `POST /questions/{id}/explanation/feedback`: "Isso ajudou?"; a new vote replaces the previous one. */
export async function sendExplanationFeedback(questionId: number, viewId: number, helpful: boolean): Promise<void> {
  await api.post(`/questions/${questionId}/explanation/feedback`, { view_id: viewId, helpful });
}

/**
 * Why an explanation did not come. Asking again would not help with `quota`
 * nor with `unavailable` (the AI could not explain this question safely).
 */
export interface ExplanationFailure {
  kind: "locked" | "quota" | "unavailable" | "other";
  message: string;
}

export function explanationFailure(error: unknown): ExplanationFailure {
  if (error instanceof ApiError) {
    if (error.isSubscriptionRequired) return { kind: "locked", message: "" };
    // Only the errors with a code carry text for the student; the AI provider's are in English.
    const message = error.code ? error.userMessage : null;
    if (error.status === 429) {
      return { kind: "quota", message: message ?? "Você atingiu o limite de uso da IA neste mês." };
    }
    if (error.code === "explanation_unavailable") {
      return { kind: "unavailable", message: message ?? "Não consegui explicar esta questão com segurança." };
    }
    if (error.status === 504) return { kind: "other", message: "A explicação demorou demais. Tente de novo." };
    return { kind: "other", message: message ?? "Não foi possível explicar a questão agora." };
  }
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return { kind: "other", message: "A explicação demorou demais. Tente de novo." };
  }
  return { kind: "other", message: "Não foi possível explicar a questão. Confira sua conexão e tente novamente." };
}

type JsonRecord = Record<string, unknown>;

function records(raw: unknown): JsonRecord[] {
  return Array.isArray(raw) ? raw.filter(isJsonObject) : [];
}

function text(raw: unknown): string {
  return typeof raw === "string" || typeof raw === "number" ? String(raw).trim() : "";
}

function parseVariant(raw: unknown): ExplanationVariant | null {
  if (!isJsonObject(raw)) return null;
  const level = LEVELS.find((value) => value === raw.level);
  const format = FORMATS.find((value) => value === raw.format);
  return level && format ? { level, format } : null;
}

/** Null without the main text or with a level or format this version cannot ask for again. */
export function parseQuestionExplanation(payload: unknown): QuestionExplanation | null {
  if (!isJsonObject(payload)) return null;
  const variant = parseVariant(payload);
  const why = text(payload.why);
  if (!variant || !why) return null;
  const viewId = Number(payload.view_id);
  return {
    ...variant,
    viewId: Number.isInteger(viewId) && viewId > 0 ? viewId : null,
    formatReason: text(payload.format_reason) || null,
    why,
    others: records(payload.others)
      .map((item) => ({ letter: text(item.letter).toUpperCase(), text: text(item.text) }))
      .filter((item) => item.letter !== "" && item.text !== ""),
    keep: text(payload.keep),
    lowConfidence: payload.low_confidence === true,
    helpful: typeof payload.helpful === "boolean" ? payload.helpful : null,
    simpler: parseVariant(payload.simpler),
  };
}
