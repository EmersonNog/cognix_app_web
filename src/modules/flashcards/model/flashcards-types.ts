/** Web twin of the app's flashcard models and parsers (`lib/services/flashcards/*`). */
export interface FlashcardItem {
  id: number;
  subject: string;
  frontText: string;
  frontImageBase64: string;
  backText: string;
  backImageBase64: string;
}

export interface FlashcardDeckProgress {
  subject: string;
  currentIndex: number;
  correctCount: number;
  wrongCount: number;
}

export interface FlashcardsPayload {
  items: FlashcardItem[];
  progressBySubject: Record<string, FlashcardDeckProgress>;
}

export type FlashcardDeckFilter = "todos" | "comImagem" | "semImagem" | "recentes";

export const FLASHCARD_FILTER_LABELS: Record<FlashcardDeckFilter, string> = {
  todos: "Todos",
  comImagem: "Com imagem",
  semImagem: "Sem imagem",
  recentes: "Recentes",
};

type ApiRecord = Record<string, unknown>;

function record(value: unknown): ApiRecord {
  return typeof value === "object" && value !== null ? (value as ApiRecord) : {};
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function num(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parseFlashcardItem(payload: unknown): FlashcardItem {
  const body = record(payload);
  return {
    id: num(body.id),
    subject: str(body.subject).trim(),
    frontText: str(body.front_text).trim(),
    frontImageBase64: str(body.front_image_base64).trim(),
    backText: str(body.back_text).trim(),
    backImageBase64: str(body.back_image_base64).trim(),
  };
}

export function parseFlashcardDeckProgress(payload: unknown): FlashcardDeckProgress {
  const body = record(payload);
  return {
    subject: str(body.subject).trim(),
    currentIndex: num(body.current_index),
    correctCount: num(body.correct_count),
    wrongCount: num(body.wrong_count),
  };
}

export function parseFlashcardsPayload(payload: unknown): FlashcardsPayload {
  const body = record(payload);
  const rawItems = Array.isArray(body.items) ? body.items : [];
  const rawStates = Array.isArray(body.deck_states) ? body.deck_states : [];
  const progressBySubject: Record<string, FlashcardDeckProgress> = {};
  for (const rawState of rawStates) {
    const state = parseFlashcardDeckProgress(rawState);
    if (state.subject) progressBySubject[state.subject] = state;
  }
  return { items: rawItems.map(parseFlashcardItem), progressBySubject };
}

export function normalizeFlashcardSubject(subject: string): string {
  const trimmed = subject.trim();
  return trimmed.length === 0 ? "Sem matéria" : trimmed;
}

export function flashcardImageSrc(imageBase64: string): string {
  const value = imageBase64.trim();
  if (!value) return "";
  if (value.startsWith("data:") || value.startsWith("http") || value.startsWith("blob:")) return value;
  if (value.startsWith("/9j/")) return `data:image/jpeg;base64,${value}`;
  if (value.startsWith("UklGR")) return `data:image/webp;base64,${value}`;
  return `data:image/png;base64,${value}`;
}

export function flashcardDeckStatus(cardCount: number, reviewedCount: number): string {
  const cards = `${cardCount} ${cardCount === 1 ? "cartão" : "cartões"}`;
  const reviewed = Math.max(0, Math.min(cardCount, reviewedCount));
  if (cardCount > 0 && reviewed >= cardCount) return `${cards} · revisado`;
  if (reviewed > 0) return `${cards} · ${reviewed} revisados`;
  return cards;
}
