import type { TrainingSessionState } from "@/src/modules/training/model/training-session-state";
import type { AttemptResult, QuestionItem } from "@/src/modules/training/model/training-types";

export interface TrainingSessionViewData {
  currentQuestion: QuestionItem | null;
  /** Outcome of the question on screen, while its feedback shows. */
  currentResult: AttemptResult | null;
  pendingLetter: string | null;
  confirmedLetter: string | null;
  /** Every sent answer, by question id (result list). */
  results: Record<number, AttemptResult>;
}

export function selectTrainingSessionViewData(state: TrainingSessionState): TrainingSessionViewData {
  const currentQuestion = state.questions[state.currentIndex] ?? null;
  const results: Record<number, AttemptResult> = {};
  state.questions.forEach((question) => {
    const letter = state.selections[question.id];
    if (letter === undefined) return;
    results[question.id] = {
      question_id: question.id,
      selected_letter: letter,
      is_correct: state.isCorrect[question.id] ?? null,
      correct_letter: state.correctLetter[question.id] || undefined,
    };
  });

  return {
    currentQuestion,
    currentResult: currentQuestion && state.phase === "feedback" ? (results[currentQuestion.id] ?? null) : null,
    pendingLetter: currentQuestion ? (state.pending[currentQuestion.id] ?? null) : null,
    confirmedLetter: currentQuestion ? (state.selections[currentQuestion.id] ?? null) : null,
    results,
  };
}
