/**
 * "Entender a questão" (`POST /questions/{id}/explanation`): why the right
 * alternative is right and the others are not, written by the AI at the
 * student's level, after the question was answered.
 */

export type ExplanationLevel = "base" | "intermediario" | "avancado";

export type ExplanationFormat = "direta" | "passo_a_passo" | "exemplo";

/** One version of an explanation of a question. */
export interface ExplanationVariant {
  level: ExplanationLevel;
  format: ExplanationFormat;
}

export interface QuestionExplanation extends ExplanationVariant {
  /** Names this student's view in the feedback; null when missing: it cannot be voted on. */
  viewId: number | null;
  /** Why this format was picked, e.g. "Você costuma achar os exemplos mais úteis."; null when nothing to say. */
  formatReason: string | null;
  why: string;
  others: { letter: string; text: string }[];
  /** One sentence to remember; may be empty. */
  keep: string;
  lowConfidence: boolean;
  /** The student's vote on "Isso ajudou?"; null until then. */
  helpful: boolean | null;
  /** What "Mais simples" asks for; null in the simplest one. */
  simpler: ExplanationVariant | null;
}

export function explanationKey({ level, format }: ExplanationVariant): string {
  return `${level}|${format}`;
}

/** The student's own answer first, as it is the one to understand; the others in the exam's order. */
export function sortExplainedAlternatives(
  others: QuestionExplanation["others"],
  selectedLetter: string | null,
): QuestionExplanation["others"] {
  const own = others.filter((item) => item.letter === selectedLetter);
  return own.length === 0 ? others : [...own, ...others.filter((item) => item.letter !== selectedLetter)];
}
