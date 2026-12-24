import type {
  CompletedSessionResult,
  QuestionItem,
  TrailSessionSource,
  TrainingSessionMode,
} from "@/src/modules/training/model/training-types";

export type TrainingSessionPhase =
  | "loading"
  | "active"
  | "submitting"
  | "feedback"
  | "results"
  | "empty"
  | "error";

/** What the student asked for: the mode, and for rounds their size and assuntos. */
export interface TrainingSessionSetup {
  mode: TrainingSessionMode;
  roundSize: number;
  temas: string[];
  /** Trail unit or checkpoint the questions come from; null for subject training. */
  trail: TrailSessionSource | null;
  /**
   * Caderno de erros session: the area of the matéria filter (the label keeps
   * only the matéria); null for every other session or no area given.
   */
  notebookArea: string | null;
}

/** Answers keyed by question id. */
export interface TrainingSessionAnswers {
  /** Letter marked but not sent yet. */
  pending: Record<number, string>;
  /** Letter sent to `/attempts`. */
  selections: Record<number, string>;
  isCorrect: Record<number, boolean | null>;
  correctLetter: Record<number, string>;
}

/**
 * Session clock (app's stopwatch + _elapsedOffset): seconds banked before
 * `startedAt` (epoch ms), plus wall time since then unless paused. Shown in the
 * header and used for each question's `time_seconds`, so a pause stops both.
 */
export interface SessionClock {
  baseSeconds: number;
  startedAt: number;
  paused: boolean;
}

export function clockSeconds(clock: SessionClock, now: number): number {
  return clock.paused ? clock.baseSeconds : clock.baseSeconds + Math.max(0, now - clock.startedAt) / 1000;
}

/** Outcome of loading a session (training-session-restore.ts). */
export type TrainingSessionLoad =
  | { kind: "fresh"; questions: QuestionItem[]; levelText: string | null }
  | ({
      kind: "restored";
      questions: QuestionItem[];
      roundSize: number;
      temas: string[];
      currentIndex: number;
      elapsedSeconds: number;
      paused: boolean;
      /** Null when the round has none or was saved by an older version. */
      levelText: string | null;
      /** Question whose just-sent answer was on screen (app's _feedbackQuestionId). */
      feedbackQuestionId: number | null;
    } & TrainingSessionAnswers)
  | {
      kind: "completed";
      result: CompletedSessionResult;
      /** Null when only the summary was saved (e.g. finished in the app). */
      review: ({ questions: QuestionItem[] } & Omit<TrainingSessionAnswers, "pending">) | null;
    };

export interface TrainingSessionState extends TrainingSessionSetup, TrainingSessionAnswers {
  phase: TrainingSessionPhase;
  questions: QuestionItem[];
  /** How a round was fitted to the student's level; null for every other session. */
  levelText: string | null;
  currentIndex: number;
  /**
   * Question whose answer was just sent, feedback still on screen (app's
   * _feedbackQuestionId). Null when an answered question is only revisited.
   */
  feedbackQuestionId: number | null;
  /** Set when the session finished (phase `results`). */
  result: CompletedSessionResult | null;
  /** "Simulado/Rodada/Revisão restaurada…" until the student acts. */
  restoredNotice: boolean;
  /** The last answer could not be saved; "Responder" tries again. */
  submitFailed: boolean;
  /** `error` because the questions need an active plan. */
  locked: boolean;
  clock: SessionClock;
  /** Bumped by every change worth saving; 0 = nothing to save yet. */
  revision: number;
}

export type TrainingSessionAction =
  | { type: "LOADING"; setup: TrainingSessionSetup }
  | { type: "LOADED"; load: TrainingSessionLoad; now: number }
  | { type: "ERROR"; locked: boolean }
  | { type: "SELECT"; questionId: number; letter: string }
  | { type: "SUBMIT_START" }
  | { type: "SUBMIT_DONE"; questionId: number; letter: string; isCorrect: boolean | null; correctLetter: string | null }
  | { type: "SUBMIT_FAILED"; locked: boolean }
  | { type: "NEXT"; elapsedSeconds: number }
  | { type: "PREV" }
  | { type: "TOGGLE_PAUSE"; now: number };

export function initialTrainingSessionState(setup: TrainingSessionSetup): TrainingSessionState {
  return {
    ...setup,
    phase: "loading",
    questions: [],
    levelText: null,
    currentIndex: 0,
    pending: {},
    selections: {},
    isCorrect: {},
    correctLetter: {},
    feedbackQuestionId: null,
    result: null,
    restoredNotice: false,
    submitFailed: false,
    locked: false,
    clock: { baseSeconds: 0, startedAt: 0, paused: false },
    revision: 0,
  };
}

export function trainingSessionReducer(
  state: TrainingSessionState,
  action: TrainingSessionAction,
): TrainingSessionState {
  switch (action.type) {
    case "LOADING":
      return initialTrainingSessionState(action.setup);

    case "LOADED":
      return applyLoad(state, action.load, action.now);

    case "ERROR":
      return { ...state, phase: "error", locked: action.locked };

    case "SELECT":
      if (state.phase !== "active") return state;
      return {
        ...state,
        pending: { ...state.pending, [action.questionId]: action.letter },
        restoredNotice: false,
        submitFailed: false,
        revision: state.revision + 1,
      };

    case "SUBMIT_START":
      return { ...state, phase: "submitting", restoredNotice: false, submitFailed: false };

    case "SUBMIT_DONE": {
      const pending = { ...state.pending };
      delete pending[action.questionId];
      const correctLetter = { ...state.correctLetter };
      if (action.correctLetter) correctLetter[action.questionId] = action.correctLetter;
      return {
        ...state,
        phase: "feedback",
        pending,
        selections: { ...state.selections, [action.questionId]: action.letter },
        isCorrect: { ...state.isCorrect, [action.questionId]: action.isCorrect },
        correctLetter,
        feedbackQuestionId: action.questionId,
        revision: state.revision + 1,
      };
    }

    case "SUBMIT_FAILED":
      return action.locked
        ? { ...state, phase: "error", locked: true }
        : { ...state, phase: "active", submitFailed: true };

    case "NEXT": {
      const next = state.currentIndex + 1;
      if (next >= state.questions.length) {
        return {
          ...state,
          phase: "results",
          currentIndex: state.questions.length,
          feedbackQuestionId: null,
          result: buildResult(state, action.elapsedSeconds),
          restoredNotice: false,
          revision: state.revision + 1,
        };
      }
      return { ...phaseAt(state, next), restoredNotice: false, revision: state.revision + 1 };
    }

    case "PREV":
      if (state.currentIndex <= 0 || state.phase === "submitting") return state;
      return { ...phaseAt(state, state.currentIndex - 1), restoredNotice: false, revision: state.revision + 1 };

    // App's _togglePauseForState: pausing banks the running time, resuming restarts the stopwatch.
    // Not while an answer is on its way: its tracking was taken with the clock as it was.
    case "TOGGLE_PAUSE": {
      if (state.phase !== "active" && state.phase !== "feedback") return state;
      const clock: SessionClock = state.clock.paused
        ? { baseSeconds: state.clock.baseSeconds, startedAt: action.now, paused: false }
        : { baseSeconds: clockSeconds(state.clock, action.now), startedAt: action.now, paused: true };
      return { ...state, clock, revision: state.revision + 1 };
    }

    default:
      return state;
  }
}

/** Moves to `index`: an answered question shows its feedback (locked), others are open. */
function phaseAt(state: TrainingSessionState, index: number): TrainingSessionState {
  const question = state.questions[index];
  const answered = question !== undefined && state.selections[question.id] !== undefined;
  return {
    ...state,
    phase: answered ? "feedback" : "active",
    currentIndex: index,
    feedbackQuestionId: null,
    submitFailed: false,
  };
}

/** App's _finishSessionForState: answered = answers with a known outcome. */
function buildResult(state: TrainingSessionState, elapsedSeconds: number): CompletedSessionResult {
  const outcomes = state.questions.map((question) => state.isCorrect[question.id]);
  const correctAnswers = outcomes.filter((outcome) => outcome === true).length;
  const wrongAnswers = outcomes.filter((outcome) => outcome === false).length;
  return {
    totalQuestions: state.questions.length,
    answeredQuestions: correctAnswers + wrongAnswers,
    correctAnswers,
    wrongAnswers,
    elapsedSeconds: Math.max(0, Math.round(elapsedSeconds)),
    ...(state.mode === "full" ? {} : { mode: state.mode }),
  };
}

function applyLoad(state: TrainingSessionState, load: TrainingSessionLoad, now: number): TrainingSessionState {
  if (load.kind === "completed") {
    return {
      ...state,
      phase: "results",
      questions: load.review?.questions ?? [],
      currentIndex: load.review?.questions.length ?? 0,
      selections: load.review?.selections ?? {},
      isCorrect: load.review?.isCorrect ?? {},
      correctLetter: load.review?.correctLetter ?? {},
      result: load.result,
      revision: 0,
    };
  }

  if (load.questions.length === 0) return { ...state, phase: "empty" };

  if (load.kind === "fresh") {
    return {
      ...state,
      phase: "active",
      questions: load.questions,
      levelText: load.levelText,
      currentIndex: 0,
      clock: { baseSeconds: 0, startedAt: now, paused: false },
      revision: 1,
    };
  }

  const restored: TrainingSessionState = {
    ...state,
    roundSize: state.mode === "full" ? state.roundSize : load.roundSize,
    temas: state.mode === "full" ? [] : load.temas,
    questions: load.questions,
    levelText: load.levelText,
    pending: load.pending,
    selections: load.selections,
    isCorrect: load.isCorrect,
    correctLetter: load.correctLetter,
    restoredNotice: true,
    clock: { baseSeconds: load.elapsedSeconds, startedAt: now, paused: load.paused },
    revision: 1,
  };
  const atIndex = phaseAt(restored, Math.min(Math.max(load.currentIndex, 0), load.questions.length - 1));
  const current = atIndex.questions[atIndex.currentIndex];
  const fresh = atIndex.phase === "feedback" && current !== undefined && current.id === load.feedbackQuestionId;
  return fresh ? { ...atIndex, feedbackQuestionId: current.id } : atIndex;
}
