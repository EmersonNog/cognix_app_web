"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { submitAttempt } from "@/src/modules/training/model/training-api";
import {
  clearLocal,
  deleteRemoteSession,
  saveRemoteSession,
  writeLocal,
} from "@/src/modules/training/model/session-persistence";
import { loadTrainingSession } from "@/src/modules/training/model/training-session-restore";
import { selectTrainingSessionViewData } from "@/src/modules/training/model/training-session-selectors";
import {
  canPersistTrainingSessionState,
  buildTrainingSessionSnapshot,
} from "@/src/modules/training/model/training-session-snapshot";
import {
  INITIAL_TRAINING_SESSION_STATE,
  trainingSessionReducer,
  type TrainingSessionPhase,
  type TrainingSessionState,
} from "@/src/modules/training/model/training-session-state";

export type Phase = TrainingSessionPhase;

export function useTrainingSession(disciplina: string, subcategoria: string) {
  const [state, dispatch] = useReducer(trainingSessionReducer, INITIAL_TRAINING_SESSION_STATE);
  const [retryCount, setRetryCount] = useState(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!disciplina || !subcategoria) return;
    let cancelled = false;

    dispatch({ type: "RESTORING" });

    loadTrainingSession(disciplina, subcategoria)
      .then(({ questions, restore, completed }) => {
        if (cancelled) return;
        dispatch({ type: "LOADED", questions, restore, completed });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        dispatch({ type: "ERROR", msg: toTrainingSessionErrorMessage(err) });
      });

    return () => {
      cancelled = true;
    };
  }, [disciplina, subcategoria, retryCount]);

  const persistState = useCallback((currentState: TrainingSessionState) => {
    if (!canPersistTrainingSessionState(currentState)) return;

    const snapshot = buildTrainingSessionSnapshot(currentState, disciplina, subcategoria);
    writeLocal(snapshot);

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void saveRemoteSession(snapshot);
    }, 2000);
  }, [disciplina, subcategoria]);

  useEffect(() => {
    persistState(state);
  }, [persistState, state]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  const selectOption = useCallback((letter: string) => {
    const question = state.questions[state.currentIndex];
    if (!question || state.phase !== "active") return;
    dispatch({ type: "SELECT", questionId: question.id, letter });
  }, [state.currentIndex, state.phase, state.questions]);

  const confirm = useCallback(async () => {
    if (state.phase !== "active") return;

    const question = state.questions[state.currentIndex];
    if (!question) return;

    const letter = state.pending[question.id];
    if (!letter) return;

    dispatch({ type: "SUBMIT_START" });

    try {
      const result = await submitAttempt({
        question_id: question.id,
        selected_letter: letter,
        discipline: disciplina,
        subcategory: subcategoria,
      });
      dispatch({ type: "SUBMIT_DONE", questionId: question.id, letter, result });
    } catch {
      dispatch({
        type: "SUBMIT_DONE",
        questionId: question.id,
        letter,
        result: { question_id: question.id, selected_letter: letter, is_correct: null },
      });
    }
  }, [disciplina, state.currentIndex, state.pending, state.phase, state.questions, subcategoria]);

  const next = useCallback(() => dispatch({ type: "NEXT" }), []);
  const prev = useCallback(() => dispatch({ type: "PREV" }), []);

  const retry = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    clearLocal(disciplina, subcategoria);
    void deleteRemoteSession(disciplina, subcategoria);
    dispatch({ type: "RESET" });
    setRetryCount((current) => current + 1);
  }, [disciplina, subcategoria]);

  const viewData = selectTrainingSessionViewData(state);

  return {
    phase: state.phase,
    questions: state.questions,
    currentIndex: state.currentIndex,
    currentQuestion: viewData.currentQuestion,
    currentResult: viewData.currentResult,
    pendingLetter: viewData.pendingLetter,
    confirmedLetter: viewData.confirmedLetter,
    selections: state.selections,
    results: viewData.results,
    errorMsg: state.errorMsg,
    totalAnswered: viewData.totalAnswered,
    totalCorrect: viewData.totalCorrect,
    selectOption,
    confirm,
    next,
    prev,
    retry,
  };
}

function toTrainingSessionErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.isSubscriptionRequired) {
    return "Conteúdo bloqueado.";
  }

  if (err instanceof Error && err.message) {
    return err.message;
  }

  return "Erro inesperado.";
}
