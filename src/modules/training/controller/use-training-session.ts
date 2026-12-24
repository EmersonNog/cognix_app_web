"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { reportQuestion, submitAttempt } from "@/src/modules/training/model/training-api";
import {
  clearLocal,
  deleteRemoteSession,
  saveRemoteSession,
  writeLocal,
} from "@/src/modules/training/model/session-persistence";
import { TrainingQuestionTracker } from "@/src/modules/training/model/training-question-tracker";
import { loadTrainingSession } from "@/src/modules/training/model/training-session-restore";
import { selectTrainingSessionViewData } from "@/src/modules/training/model/training-session-selectors";
import { buildTrainingSessionSnapshot } from "@/src/modules/training/model/training-session-snapshot";
import {
  clockSeconds,
  initialTrainingSessionState,
  trainingSessionReducer,
  type TrainingSessionSetup,
} from "@/src/modules/training/model/training-session-state";
import type { QuestionReportReason, TrainingSessionSnapshot } from "@/src/modules/training/model/training-types";
import { postTrailCheckpointResult } from "@/src/modules/trail/model/trail-api";
import { TRAIL_CHECKPOINT_SIZE, type TrailCheckpointResult } from "@/src/modules/trail/model/trail-types";

/**
 * Score report of a finished trail checkpoint (app's checkpointResult):
 * undefined while it is on its way, null when the API refused or failed.
 */
export type CheckpointReport = TrailCheckpointResult | null | undefined;

/** Delay before an in-progress snapshot goes to the server (the local copy is immediate). */
const REMOTE_SAVE_DELAY_MS = 2000;

export function useTrainingSession(discipline: string, subcategory: string, initialSetup: TrainingSessionSetup) {
  const [state, dispatch] = useReducer(trainingSessionReducer, initialSetup, initialTrainingSessionState);
  // Bumped by "Refazer simulado" / "Mais N" to load a new session of the same setup.
  const [request, setRequest] = useState({ setup: initialSetup, key: 0 });
  const tracker = useRef<TrainingQuestionTracker | null>(null);
  const saveTimer = useRef<number | null>(null);
  const pendingRemote = useRef<TrainingSessionSnapshot | null>(null);
  const finishSave = useRef<Promise<void> | null>(null);
  const savedRevision = useRef(0);
  const [checkpointReport, setCheckpointReport] = useState<CheckpointReport>(undefined);

  useEffect(() => {
    if (!discipline || !subcategory) return;
    let cancelled = false;

    loadTrainingSession(discipline, subcategory, request.setup)
      .then((load) => {
        if (cancelled) return;
        tracker.current = new TrainingQuestionTracker();
        dispatch({ type: "LOADED", load, now: Date.now() });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        dispatch({ type: "ERROR", locked: err instanceof ApiError && err.isSubscriptionRequired });
      });

    return () => {
      cancelled = true;
    };
  }, [discipline, subcategory, request]);

  // Local copy after every change, server copy debounced; a finished session is sent at once.
  useEffect(() => {
    if (state.revision === 0 || state.revision === savedRevision.current) return;
    savedRevision.current = state.revision;
    const snapshot = buildTrainingSessionSnapshot(state, discipline, subcategory, clockSeconds(state.clock, Date.now()));
    if (!snapshot) return;

    writeLocal(snapshot);
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    saveTimer.current = null;

    if (snapshot.completed) {
      pendingRemote.current = null;
      finishSave.current = saveRemoteSession(snapshot);
      // A finished trail checkpoint reports its score (app's _submitCheckpointResultForState).
      const trail = state.trail;
      if (trail?.kind === "checkpoint" && snapshot.result.totalQuestions === TRAIL_CHECKPOINT_SIZE) {
        postTrailCheckpointResult(trail.slug, trail.checkpointId, snapshot.result.correctAnswers, TRAIL_CHECKPOINT_SIZE).then(
          (result) => setCheckpointReport(result),
          () => setCheckpointReport(null),
        );
      }
      return;
    }
    pendingRemote.current = snapshot;
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = null;
      const pending = pendingRemote.current;
      pendingRemote.current = null;
      if (pending) void saveRemoteSession(pending);
    }, REMOTE_SAVE_DELAY_MS);
  }, [state, discipline, subcategory]);

  // Leaving the page sends the pending snapshot right away (app's back navigation).
  useEffect(() => {
    return () => {
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
      const pending = pendingRemote.current;
      pendingRemote.current = null;
      if (pending) void saveRemoteSession(pending);
    };
  }, []);

  const viewData = selectTrainingSessionViewData(state);
  const currentQuestionId =
    state.phase === "active" || state.phase === "submitting" || state.phase === "feedback"
      ? viewData.currentQuestion?.id
      : undefined;

  // Time on a question counts while it is on screen and the clock runs.
  const sessionClock = state.clock;
  useEffect(() => {
    if (currentQuestionId !== undefined) tracker.current?.focus(currentQuestionId, clockSeconds(sessionClock, Date.now()));
  }, [currentQuestionId, sessionClock]);

  function selectOption(letter: string) {
    const question = viewData.currentQuestion;
    if (!question || state.phase !== "active") return;
    dispatch({ type: "SELECT", questionId: question.id, letter });
  }

  function markHintOpened() {
    if (currentQuestionId !== undefined) tracker.current?.markHint(currentQuestionId);
  }

  /** "Pedir ajuda": the answer reports that the voice tutor was used. */
  function markTutorUsed() {
    if (currentQuestionId !== undefined) tracker.current?.markTutor(currentQuestionId);
  }

  async function confirm() {
    const question = viewData.currentQuestion;
    const letter = viewData.pendingLetter;
    if (state.phase !== "active" || !question || !letter) return;

    dispatch({ type: "SUBMIT_START" });
    const tracking = tracker.current?.snapshot(question.id, clockSeconds(state.clock, Date.now())) ?? {
      usedHint: false,
      usedTutor: false,
      timeSeconds: 0,
    };

    try {
      const result = await submitAttempt({
        question_id: question.id,
        selected_letter: letter,
        discipline,
        subcategory,
        used_hint: tracking.usedHint,
        used_tutor: tracking.usedTutor,
        time_seconds: tracking.timeSeconds,
      });
      tracker.current?.reset(question.id, clockSeconds(state.clock, Date.now()));
      // Same fallback as the app: the question's own answer key when the API has none.
      const correctLetter = result.correct_letter?.trim().toUpperCase() || question.answerKey || null;
      const isCorrect =
        typeof result.is_correct === "boolean"
          ? result.is_correct
          : correctLetter
            ? letter.toUpperCase() === correctLetter
            : null;
      dispatch({ type: "SUBMIT_DONE", questionId: question.id, letter, isCorrect, correctLetter });
    } catch (err: unknown) {
      dispatch({ type: "SUBMIT_FAILED", locked: err instanceof ApiError && err.isSubscriptionRequired });
    }
  }

  function next() {
    dispatch({ type: "NEXT", elapsedSeconds: clockSeconds(state.clock, Date.now()) });
  }

  function prev() {
    dispatch({ type: "PREV" });
  }

  /** Tap on the header timer (app's _togglePause). */
  function togglePause() {
    dispatch({ type: "TOGGLE_PAUSE", now: Date.now() });
  }

  /** Sends a report about the question on screen; rejects when the API refuses it. */
  async function reportCurrentQuestion(reasons: QuestionReportReason[], details: string) {
    const question = viewData.currentQuestion;
    if (!question) return;
    const trimmed = details.trim();
    await reportQuestion(question.id, {
      reasons,
      discipline,
      subcategory,
      ...(trimmed ? { details: trimmed } : {}),
    });
  }

  /** App's _startSession: clears the saved session (local and server) and starts a new one of the same setup. */
  async function restart() {
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    saveTimer.current = null;
    pendingRemote.current = null;
    const setup: TrainingSessionSetup = {
      mode: state.mode,
      roundSize: state.roundSize,
      temas: state.temas,
      trail: state.trail,
      notebookArea: state.notebookArea,
    };
    dispatch({ type: "LOADING", setup });
    setCheckpointReport(undefined);
    // The finished session may still be on its way to the server.
    await finishSave.current;
    finishSave.current = null;
    clearLocal(discipline, subcategory);
    await deleteRemoteSession(discipline, subcategory);
    savedRevision.current = 0;
    setRequest((current) => ({ setup, key: current.key + 1 }));
  }

  return {
    phase: state.phase,
    mode: state.mode,
    roundSize: state.roundSize,
    temas: state.temas,
    questions: state.questions,
    levelText: state.levelText,
    currentIndex: state.currentIndex,
    currentQuestion: viewData.currentQuestion,
    currentResult: viewData.currentResult,
    pendingLetter: viewData.pendingLetter,
    confirmedLetter: viewData.confirmedLetter,
    /** Feedback of the answer just sent (app's isFreshAnswerFeedback): "anterior" waits for "Próxima". */
    freshFeedback:
      state.phase === "feedback" &&
      state.feedbackQuestionId !== null &&
      state.feedbackQuestionId === viewData.currentQuestion?.id,
    results: viewData.results,
    isCorrect: state.isCorrect,
    result: state.result,
    restoredNotice: state.restoredNotice,
    submitFailed: state.submitFailed,
    locked: state.locked,
    clock: state.clock,
    selectOption,
    markHintOpened,
    markTutorUsed,
    confirm,
    next,
    prev,
    togglePause,
    reportCurrentQuestion,
    restart,
    trail: state.trail,
    checkpointReport,
  };
}
