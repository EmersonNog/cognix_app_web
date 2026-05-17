import type { AttemptResult, QuestionItem } from "@/src/modules/training/model/training-types";

export type TrainingSessionPhase =
  | "loading"
  | "restoring"
  | "active"
  | "submitting"
  | "feedback"
  | "results"
  | "error";

export interface TrainingSessionState {
  phase: TrainingSessionPhase;
  questions: QuestionItem[];
  currentIndex: number;
  pending: Record<number, string>;
  selections: Record<number, string>;
  isCorrect: Record<number, boolean | null>;
  correctLetter: Record<number, string>;
  feedbackQuestionId: number | null;
  errorMsg: string;
}

export type TrainingSessionAction =
  | { type: "RESTORING" }
  | {
      type: "LOADED";
      questions: QuestionItem[];
      restore?: Partial<TrainingSessionState>;
      completed?: boolean;
    }
  | { type: "ERROR"; msg: string }
  | { type: "SELECT"; questionId: number; letter: string }
  | { type: "SUBMIT_START" }
  | { type: "SUBMIT_DONE"; questionId: number; letter: string; result: AttemptResult }
  | { type: "NEXT" }
  | { type: "PREV" }
  | { type: "RESET" };

export const INITIAL_TRAINING_SESSION_STATE: TrainingSessionState = {
  phase: "loading",
  questions: [],
  currentIndex: 0,
  pending: {},
  selections: {},
  isCorrect: {},
  correctLetter: {},
  feedbackQuestionId: null,
  errorMsg: "",
};

export function trainingSessionReducer(
  state: TrainingSessionState,
  action: TrainingSessionAction,
): TrainingSessionState {
  switch (action.type) {
    case "RESTORING":
      return { ...state, phase: "restoring" };

    case "LOADED":
      return restoreLoadedSession(state, action);

    case "ERROR":
      return { ...state, phase: "error", errorMsg: action.msg };

    case "SELECT":
      if (state.phase !== "active") return state;
      return { ...state, pending: { ...state.pending, [action.questionId]: action.letter } };

    case "SUBMIT_START":
      return { ...state, phase: "submitting" };

    case "SUBMIT_DONE":
      return {
        ...state,
        phase: "feedback",
        selections: { ...state.selections, [action.questionId]: action.letter },
        isCorrect: { ...state.isCorrect, [action.questionId]: action.result.is_correct },
        correctLetter: {
          ...state.correctLetter,
          [action.questionId]: action.result.correct_letter ?? "",
        },
        feedbackQuestionId: action.questionId,
      };

    case "NEXT": {
      const next = state.currentIndex + 1;
      if (next >= state.questions.length) {
        return { ...state, phase: "results", currentIndex: next };
      }
      return { ...state, phase: "active", currentIndex: next, feedbackQuestionId: null };
    }

    case "PREV": {
      if (state.currentIndex <= 0) return state;
      const prev = state.currentIndex - 1;
      const prevQuestion = state.questions[prev];
      const inFeedback = prevQuestion ? Boolean(state.selections[prevQuestion.id]) : false;
      return {
        ...state,
        phase: inFeedback ? "feedback" : "active",
        currentIndex: prev,
        feedbackQuestionId: inFeedback && prevQuestion ? prevQuestion.id : null,
      };
    }

    case "RESET":
      return { ...INITIAL_TRAINING_SESSION_STATE };

    default:
      return state;
  }
}

function restoreLoadedSession(
  state: TrainingSessionState,
  action: Extract<TrainingSessionAction, { type: "LOADED" }>,
): TrainingSessionState {
  const restore = action.restore ?? {};

  if (action.completed) {
    return {
      ...state,
      phase: "results",
      questions: action.questions,
      currentIndex: action.questions.length,
      pending: {},
      selections: restore.selections ?? {},
      isCorrect: restore.isCorrect ?? {},
      correctLetter: restore.correctLetter ?? {},
      feedbackQuestionId: null,
    };
  }

  const restoredIndex = typeof restore.currentIndex === "number" ? restore.currentIndex : 0;
  const restoredQuestion = action.questions[restoredIndex];
  const hasFeedback = restoredQuestion && restore.feedbackQuestionId === restoredQuestion.id;

  return {
    ...state,
    phase: hasFeedback ? "feedback" : "active",
    questions: action.questions,
    currentIndex: restoredIndex,
    pending: {},
    selections: restore.selections ?? {},
    isCorrect: restore.isCorrect ?? {},
    correctLetter: restore.correctLetter ?? {},
    feedbackQuestionId: restore.feedbackQuestionId ?? null,
  };
}
