"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import {
  createFlashcard,
  deleteFlashcardDeck,
  fetchFlashcards,
  saveFlashcardDeckProgress,
} from "@/src/modules/flashcards/model/flashcards-api";
import {
  normalizeFlashcardSubject,
  type FlashcardDeckFilter,
  type FlashcardDeckProgress,
  type FlashcardItem,
} from "@/src/modules/flashcards/model/flashcards-types";

export interface FlashcardDeckEntry {
  subject: string;
  cards: FlashcardItem[];
}

export interface FlashcardsController {
  cards: FlashcardItem[];
  decks: FlashcardDeckEntry[];
  deckCount: number;
  progressBySubject: Record<string, FlashcardDeckProgress>;
  loading: boolean;
  locked: boolean;
  error: string | null;
  search: string;
  setSearch: (value: string) => void;
  filter: FlashcardDeckFilter;
  setFilter: (value: FlashcardDeckFilter) => void;
  reload: () => Promise<void>;
  create: (input: {
    subject: string;
    frontText: string;
    backText: string;
    frontImageBase64?: string;
    backImageBase64?: string;
  }) => Promise<boolean>;
  removeDeck: (subject: string) => Promise<boolean>;
  saveProgress: (subject: string, progress: FlashcardDeckProgress) => Promise<void>;
  clearError: () => void;
}

function buildDecks(cards: FlashcardItem[]): FlashcardDeckEntry[] {
  const bySubject = new Map<string, FlashcardItem[]>();
  for (const card of cards) {
    const subject = normalizeFlashcardSubject(card.subject);
    const list = bySubject.get(subject);
    if (list) list.push(card);
    else bySubject.set(subject, [card]);
  }
  return Array.from(bySubject.entries())
    .map(([subject, items]) => ({ subject, cards: items }))
    .sort((a, b) => b.cards.length - a.cards.length);
}

export function useFlashcards(): FlashcardsController {
  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [progressBySubject, setProgressBySubject] = useState<Record<string, FlashcardDeckProgress>>({});
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FlashcardDeckFilter>("todos");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchFlashcards()
      .then((payload) => {
        if (cancelled) return;
        setCards(payload.items);
        setProgressBySubject(payload.progressBySubject);
        setLocked(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.isSubscriptionRequired) setLocked(true);
        else setError(err instanceof ApiError ? err.userMessage ?? "Não consegui carregar seus flashcards agora." : "Não consegui carregar seus flashcards agora.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const allDecks = buildDecks(cards);
  const query = search.trim().toLowerCase();
  const decks = allDecks.filter((deck) => {
    if (query && !deck.subject.toLowerCase().includes(query)) return false;
    if (filter === "comImagem") {
      return deck.cards.some((card) => card.frontImageBase64.length > 0 || card.backImageBase64.length > 0);
    }
    if (filter === "semImagem") {
      return deck.cards.every((card) => card.frontImageBase64.length === 0 && card.backImageBase64.length === 0);
    }
    if (filter === "recentes") {
      const recentSubjects = new Set(cards.slice(0, 6).map((card) => normalizeFlashcardSubject(card.subject)));
      return recentSubjects.has(deck.subject);
    }
    return true;
  });

  async function reload() {
    setError(null);
    setLoading(true);
    setReloadKey((value) => value + 1);
  }

  async function create(input: {
    subject: string;
    frontText: string;
    backText: string;
    frontImageBase64?: string;
    backImageBase64?: string;
  }): Promise<boolean> {
    try {
      const saved = await createFlashcard(input);
      setCards((current) => [saved, ...current]);
      setError(null);
      return true;
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isSubscriptionRequired) {
        setLocked(true);
      } else {
        setError(err instanceof ApiError ? err.userMessage ?? "Não consegui salvar esse flashcard agora." : "Não consegui salvar esse flashcard agora.");
      }
      return false;
    }
  }

  async function removeDeck(subject: string): Promise<boolean> {
    try {
      await deleteFlashcardDeck(subject);
      setCards((current) => current.filter((card) => normalizeFlashcardSubject(card.subject) !== subject));
      setProgressBySubject((current) => {
        const next = { ...current };
        delete next[subject];
        return next;
      });
      return true;
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isSubscriptionRequired) {
        setLocked(true);
      } else {
        setError(err instanceof ApiError ? err.userMessage ?? "Não consegui apagar esse deck agora." : "Não consegui apagar esse deck agora.");
      }
      return false;
    }
  }

  async function saveProgress(subject: string, progress: FlashcardDeckProgress): Promise<void> {
    try {
      const saved = await saveFlashcardDeckProgress({
        subject,
        currentIndex: progress.currentIndex,
        correctCount: progress.correctCount,
        wrongCount: progress.wrongCount,
      });
      setProgressBySubject((current) => ({ ...current, [subject]: saved }));
    } catch {
      // Progress persistence must not interrupt the review; the app silently ignores too.
    }
  }

  return {
    cards,
    decks,
    deckCount: allDecks.length,
    progressBySubject,
    loading,
    locked,
    error,
    search,
    setSearch,
    filter,
    setFilter,
    reload,
    create,
    removeDeck,
    saveProgress,
    clearError: () => setError(null),
  };
}
