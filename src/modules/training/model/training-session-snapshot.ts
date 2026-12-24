import { STATE_VERSION } from "@/src/modules/training/model/session-persistence";
import type { TrainingSessionState } from "@/src/modules/training/model/training-session-state";
import type {
  QuestionItem,
  TrainingSessionSnapshot,
} from "@/src/modules/training/model/training-types";

function optionIndex(question: QuestionItem | undefined, letter: string | undefined): number {
  if (!question || !letter) return -1;
  return question.alternatives.findIndex((alternative) => alternative.letter === letter);
}

/**
 * Snapshot to save for `state` (app's buildTrainingSessionPayload /
 * buildCompletedTrainingSessionPayload), or null when there is nothing to save.
 * Full-mode snapshots omit `mode`/`roundSize`/`temas`, as the app does.
 */
export function buildTrainingSessionSnapshot(
  state: TrainingSessionState,
  discipline: string,
  subcategory: string,
  elapsedSeconds: number,
): TrainingSessionSnapshot | null {
  if (state.revision === 0 || state.questions.length === 0) return null;
  if (state.phase === "loading" || state.phase === "empty" || state.phase === "error") return null;

  const base = {
    stateVersion: STATE_VERSION,
    discipline,
    subcategory,
    savedAt: Date.now(),
    ...(state.mode === "full"
      ? {}
      : {
          mode: state.mode,
          roundSize: state.roundSize,
          ...(state.temas.length > 0 ? { temas: state.temas } : {}),
        }),
  };
  const ids = state.questions.map((question) => question.id);
  const lastSubmitted: Record<string, string> = {};
  const isCorrect: Record<string, boolean | null> = {};
  ids.forEach((id) => {
    const letter = state.selections[id];
    if (letter === undefined) return;
    lastSubmitted[id] = letter;
    isCorrect[id] = state.isCorrect[id] ?? null;
  });

  if (state.phase === "results" && state.result) {
    const correctLetter: Record<string, string> = {};
    ids.forEach((id) => {
      if (state.correctLetter[id]) correctLetter[id] = state.correctLetter[id];
    });
    return {
      ...base,
      completed: true,
      result: state.result,
      review: { questions: state.questions, lastSubmitted, isCorrect, correctLetter },
    };
  }

  const selections: Record<string, number> = {};
  const correctOptionIndexByQuestionId: Record<string, number> = {};
  state.questions.forEach((question) => {
    const marked = optionIndex(question, state.pending[question.id] ?? state.selections[question.id]);
    if (marked >= 0) selections[question.id] = marked;
    const correct = optionIndex(question, state.correctLetter[question.id]);
    if (correct >= 0) correctOptionIndexByQuestionId[question.id] = correct;
  });
  const current = state.questions[state.currentIndex];
  // Like the app, only the feedback of the answer just sent is saved as on screen.
  const inFeedback = state.phase === "feedback" && current !== undefined && state.feedbackQuestionId === current.id;
  const currentCorrect = inFeedback ? optionIndex(current, state.correctLetter[current.id]) : -1;

  return {
    ...base,
    completed: false,
    currentIndex: Math.min(state.currentIndex, state.questions.length - 1),
    questionIds: ids,
    selections,
    lastSubmitted,
    isCorrect,
    correctOptionIndexByQuestionId,
    elapsedSeconds: Math.max(0, Math.round(elapsedSeconds)),
    paused: state.clock.paused,
    totalAvailable: state.questions.length,
    offset: state.questions.length,
    showingAnswerFeedback: inFeedback,
    feedbackQuestionId: inFeedback ? current.id : null,
    currentCorrectOptionIndex: currentCorrect >= 0 ? currentCorrect : null,
    lastAnswerWasCorrect: inFeedback ? (state.isCorrect[current.id] ?? null) : null,
    questions: state.questions,
    ...(state.levelText ? { levelText: state.levelText } : {}),
  };
}
