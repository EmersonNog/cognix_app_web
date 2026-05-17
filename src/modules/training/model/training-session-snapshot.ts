import {
  buildSnapshot,
  type PersistedSessionState,
} from "@/src/modules/training/model/session-persistence";
import type { TrainingSessionState } from "@/src/modules/training/model/training-session-state";

export function canPersistTrainingSessionState(state: TrainingSessionState): boolean {
  return (
    state.questions.length > 0 &&
    state.phase !== "loading" &&
    state.phase !== "restoring" &&
    state.phase !== "error"
  );
}

export function buildTrainingSessionSnapshot(
  state: TrainingSessionState,
  disciplina: string,
  subcategoria: string,
): PersistedSessionState {
  return buildSnapshot({
    discipline: disciplina,
    subcategory: subcategoria,
    completed: state.phase === "results",
    currentIndex: state.currentIndex,
    questions: state.questions,
    selections: Object.fromEntries(Object.entries(state.selections).map(([key, value]) => [key, value])),
    isCorrect: Object.fromEntries(Object.entries(state.isCorrect).map(([key, value]) => [key, value])),
    correctLetter: Object.fromEntries(Object.entries(state.correctLetter).map(([key, value]) => [key, value])),
    showingAnswerFeedback: state.phase === "feedback",
    feedbackQuestionId: state.feedbackQuestionId,
  });
}
