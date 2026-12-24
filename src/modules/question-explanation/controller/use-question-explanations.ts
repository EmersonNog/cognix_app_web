"use client";

import { useState } from "react";
import {
  explanationFailure,
  fetchQuestionExplanation,
  sendExplanationFeedback,
  type ExplanationFailure,
} from "@/src/modules/question-explanation/model/question-explanation-api";
import {
  explanationKey,
  type ExplanationVariant,
  type QuestionExplanation,
} from "@/src/modules/question-explanation/model/question-explanation-types";

/** What the screen has of one question's explanation. */
interface ExplanationEntry {
  /** Every version already loaded, by level and format: going back to one asks nothing. */
  loaded: Record<string, QuestionExplanation>;
  /** Key of the version on screen; null before the first one. */
  shown: string | null;
  /** Request on its way; its identity tells a late answer from the current one. */
  request: { variant: ExplanationVariant | null } | null;
  failure: (ExplanationFailure & { variant: ExplanationVariant | null }) | null;
  voting: boolean;
  voteFailed: boolean;
}

/** A question's block as the component draws it. */
export interface QuestionExplanationState {
  /** False until the first request. */
  opened: boolean;
  loading: boolean;
  explanation: QuestionExplanation | null;
  failure: ExplanationEntry["failure"];
  voteFailed: boolean;
}

export interface QuestionExplanations {
  of: (questionId: number) => QuestionExplanationState;
  /** Shows a version: the loaded one, or a new request (null = the API picks the version). */
  explain: (questionId: number, variant: ExplanationVariant | null) => Promise<void>;
  /** "Isso ajudou?": marked at once and undone when the API does not save it. */
  vote: (questionId: number, helpful: boolean) => Promise<void>;
  /** A new session of questions starts with every block closed. */
  reset: () => void;
}

const EMPTY_ENTRY: ExplanationEntry = {
  loaded: {},
  shown: null,
  request: null,
  failure: null,
  voting: false,
  voteFailed: false,
};

/**
 * "Entender a questão" of every question of one screen, by question id. It
 * lives in the screen, not in the block, so going back to a question finds
 * what already came (also what arrived while another one was on screen).
 */
export function useQuestionExplanations(): QuestionExplanations {
  const [entries, setEntries] = useState<Record<number, ExplanationEntry>>({});

  /** Changes a question's entry; a question dropped by `reset` stays dropped. */
  function update(questionId: number, change: (entry: ExplanationEntry) => ExplanationEntry) {
    setEntries((current) => {
      const entry = current[questionId];
      if (!entry) return current;
      const next = change(entry);
      return next === entry ? current : { ...current, [questionId]: next };
    });
  }

  async function explain(questionId: number, variant: ExplanationVariant | null) {
    const entry = entries[questionId] ?? EMPTY_ENTRY;
    if (entry.request) return;
    if (variant && entry.loaded[explanationKey(variant)]) {
      update(questionId, (current) => ({
        ...current,
        shown: explanationKey(variant),
        failure: null,
        voteFailed: false,
      }));
      return;
    }

    const request = { variant };
    setEntries((current) => ({
      ...current,
      [questionId]: { ...(current[questionId] ?? EMPTY_ENTRY), request, failure: null, voteFailed: false },
    }));
    try {
      const explanation = await fetchQuestionExplanation(questionId, variant);
      const key = explanationKey(explanation);
      update(questionId, (current) =>
        current.request === request
          ? { ...current, request: null, shown: key, loaded: { ...current.loaded, [key]: explanation } }
          : current,
      );
    } catch (error: unknown) {
      const failure = { ...explanationFailure(error), variant };
      update(questionId, (current) =>
        current.request === request ? { ...current, request: null, failure } : current,
      );
    }
  }

  async function vote(questionId: number, helpful: boolean) {
    const entry = entries[questionId];
    const key = entry?.shown;
    const explanation = key ? entry.loaded[key] : undefined;
    if (!entry || !key || !explanation || entry.voting) return;
    const { viewId, helpful: previous } = explanation;
    if (viewId === null || previous === helpful) return;

    const withVote = (current: ExplanationEntry, value: boolean | null) => ({
      ...current.loaded,
      [key]: { ...current.loaded[key], helpful: value },
    });
    update(questionId, (current) => ({
      ...current,
      loaded: withVote(current, helpful),
      voting: true,
      voteFailed: false,
    }));
    try {
      await sendExplanationFeedback(questionId, viewId, helpful);
      update(questionId, (current) => ({ ...current, voting: false }));
    } catch {
      update(questionId, (current) => ({
        ...current,
        loaded: withVote(current, previous),
        voting: false,
        // Another version may be on screen by now: the message is about this one.
        voteFailed: current.shown === key,
      }));
    }
  }

  return {
    of(questionId) {
      const entry = entries[questionId];
      return {
        opened: entry !== undefined,
        loading: entry?.request != null,
        explanation: entry?.shown ? entry.loaded[entry.shown] : null,
        failure: entry?.failure ?? null,
        voteFailed: entry?.voteFailed ?? false,
      };
    },
    explain,
    vote,
    reset() {
      setEntries({});
    },
  };
}
