import { api } from "@/src/lib/api-client";
import {
  parseFlashcardDeckProgress,
  parseFlashcardItem,
  parseFlashcardsPayload,
  type FlashcardDeckProgress,
  type FlashcardItem,
  type FlashcardsPayload,
} from "@/src/modules/flashcards/model/flashcards-types";

export async function fetchFlashcards(): Promise<FlashcardsPayload> {
  return parseFlashcardsPayload(await api.get<unknown>("/flashcards"));
}

export async function createFlashcard({
  subject,
  frontText,
  backText,
  frontImageBase64 = "",
  backImageBase64 = "",
}: {
  subject: string;
  frontText: string;
  backText: string;
  frontImageBase64?: string;
  backImageBase64?: string;
}): Promise<FlashcardItem> {
  const payload = await api.post<unknown>("/flashcards", {
    subject,
    front_text: frontText,
    back_text: backText,
    front_image_base64: frontImageBase64,
    back_image_base64: backImageBase64,
  });
  return parseFlashcardItem(payload);
}

export async function deleteFlashcardDeck(subject: string): Promise<void> {
  const params = new URLSearchParams({ subject: subject.trim() });
  await api.delete<unknown>(`/flashcards/deck?${params}`);
}

export async function saveFlashcardDeckProgress({
  subject,
  currentIndex,
  correctCount,
  wrongCount,
}: {
  subject: string;
  currentIndex: number;
  correctCount: number;
  wrongCount: number;
}): Promise<FlashcardDeckProgress> {
  const payload = await api.post<unknown>("/flashcards/deck/progress", {
    subject,
    current_index: currentIndex,
    correct_count: correctCount,
    wrong_count: wrongCount,
  });
  return parseFlashcardDeckProgress(payload);
}
