import type { TrainingSessionState } from "@/src/modules/training/model/training-session-state";
import type { AttemptResult } from "@/src/modules/training/model/training-types";

export function selectCurrentQuestion(state: TrainingSessionState) {
  return state.questions[state.currentIndex] ?? null;
}

export function selectCurrentResult(state: TrainingSessionState): AttemptResult | null {
  const currentQuestion = selectCurrentQuestion(state);
  if (!currentQuestion) return null;

  return {
    question_id: currentQuestion.id,
    selected_letter: state.selections[currentQuestion.id] ?? "",
    is_correct: state.isCorrect[currentQuestion.id] ?? null,
    correct_letter: state.correctLetter[currentQuestion.id] || undefined,
  };
}

export function selectTrainingSessionViewData(state: TrainingSessionState) {
  const currentQuestion = selectCurrentQuestion(state);
  const currentResult = selectCurrentResult(state);

  return {
    currentQuestion,
    currentResult: state.phase === "feedback" ? currentResult : null,
    pendingLetter: currentQuestion ? (state.pending[currentQuestion.id] ?? null) : null,
    confirmedLetter: currentQuestion ? (state.selections[currentQuestion.id] ?? null) : null,
    totalAnswered: Object.keys(state.selections).length,
    totalCorrect: Object.values(state.isCorrect).filter((value) => value === true).length,
    results: buildAttemptResults(state),
  };
}

function buildAttemptResults(state: TrainingSessionState): Record<number, AttemptResult> {
  return Object.fromEntries(
    Object.entries(state.selections).map(([questionId]) => [
      questionId,
      {
        question_id: Number(questionId),
        selected_letter: state.selections[Number(questionId)],
        is_correct: state.isCorrect[Number(questionId)] ?? null,
        correct_letter: state.correctLetter[Number(questionId)] || undefined,
      },
    ]),
  ) as Record<number, AttemptResult>;
}
