export interface QuestionAlternative {
  letter: string;
  text: string;
  fileUrl?: string;
}

export interface QuestionItem {
  id: number;
  statement: string;
  alternatives: QuestionAlternative[];
  subcategory: string;
  discipline: string;
  year?: number;
  alternativesIntroduction?: string;
  answerKey?: string;
  tip?: string;
  /** Credit for the question's origin (e.g. "ENEM 2020 · INEP"), shown discreetly. */
  source?: string;
}

export interface QuestionsPage {
  items: QuestionItem[];
  total?: number;
  limit: number;
  offset: number;
}

export interface SubcategoryItem {
  name: string;
  total: number;
  discipline: string;
}

export interface AttemptPayload {
  question_id: number;
  selected_letter: string;
  discipline: string;
  subcategory: string;
  /** Whether the hint was opened before answering. */
  used_hint: boolean;
  /** Whether the voice tutor was called on this question ("Pedir ajuda"). */
  used_tutor: boolean;
  /** Active seconds spent on the question (0–3600). */
  time_seconds: number;
}

export interface AttemptResult {
  question_id: number;
  selected_letter: string;
  is_correct: boolean | null;
  correct_letter?: string;
}

/** Problems a student can flag on a question (API's QUESTION_REPORT_REASONS). */
export type QuestionReportReason =
  | "missing_statement"
  | "missing_image"
  | "broken_image"
  | "alternatives_issue"
  | "wrong_answer"
  | "other";

/** `POST /questions/{id}/report`: `other` goes alone and needs `details` (max 1000 chars). */
export interface QuestionReportPayload {
  reasons: QuestionReportReason[];
  discipline: string;
  subcategory: string;
  details?: string;
}

/** One report per student and question: sending again replaces the previous one. */
export interface QuestionReportResult {
  status: string;
  report_id: number;
  question_id: number;
  /** `reasons` joined by commas. */
  reason: string;
  reasons: QuestionReportReason[];
}

/**
 * `full` walks every question of the subcategory (simulado); `round` and
 * `review` load one short round from `GET /questions/round`; `checkpoint` is
 * a trail checkpoint, 10 mixed questions with a pass mark of 7 (app's
 * TrainingSessionMode).
 */
export type TrainingSessionMode = "full" | "round" | "review" | "checkpoint";

/**
 * Where a trail session takes its questions from (app's TrainingTrailSource):
 * one unit round or a checkpoint, both from `/trails/...` instead of a
 * discipline/subcategory query.
 */
export type TrailSessionSource =
  | { kind: "unit"; slug: string; unitId: string }
  | { kind: "checkpoint"; slug: string; checkpointId: string };

/** `GET /questions/progress`: questions of a subcategory (or of some temas) and the student's answers. */
export interface QuestionProgress {
  total: number;
  answered: number;
  /** Questions whose latest answer was wrong. */
  wrong: number;
}

/** One assunto (tema) inside a subcategory, with the student's progress. */
export interface QuestionTemaItem {
  name: string;
  total: number;
  answered: number;
  wrong: number;
  /** Share of the matéria's questions in recent exams (whole %); null when the matéria has too few. */
  pct: number | null;
}

/** `GET /questions/articles` (OAB): a law article and how many questions cite it. */
export interface OabArticle {
  norma: string;
  artigo: string;
  questoes: number;
}

/** `GET /questions/round`: one round of unanswered (`new`) or latest-wrong (`review`) questions. */
export interface QuestionRound {
  items: QuestionItem[];
  mode: "new" | "review";
  size: number;
  remaining: number;
  total: number;
  /** "Rodada no seu nível: 3 fáceis, 5 médias e 2 difíceis."; null when the round was not fitted to the student. */
  levelText: string | null;
}

/** Tag on a subject cover: "Em andamento" / "Concluída", or none. */
export type SubjectStatus = "available" | "inProgress" | "completed";

/** Modes saved in a snapshot; the full simulado omits the key, as the app does. */
export type RoundSessionMode = Exclude<TrainingSessionMode, "full">;

/**
 * Saved session, in the app's format (training_session_state_codec.dart) so
 * `POST /sessions` accepts it and the app and the web resume each other's
 * sessions. One slot per subcategory, locally and on the server.
 */
interface TrainingSessionSnapshotBase {
  stateVersion: number;
  discipline: string;
  subcategory: string;
  /** Epoch milliseconds; the newer of the local and the server copy wins. */
  savedAt: number;
  /** Omitted for the full simulado (a missing mode means full). */
  mode?: RoundSessionMode;
  roundSize?: number;
  /** Assuntos a round was narrowed to; omitted = the whole subcategory. */
  temas?: string[];
}

export interface InProgressSessionSnapshot extends TrainingSessionSnapshotBase {
  completed: false;
  currentIndex: number;
  questionIds: number[];
  /** Question id → index of the alternative currently marked. */
  selections: Record<string, number>;
  /** Question id → letter sent to `/attempts`. */
  lastSubmitted: Record<string, string>;
  isCorrect: Record<string, boolean | null>;
  correctOptionIndexByQuestionId: Record<string, number>;
  elapsedSeconds: number;
  paused: boolean;
  totalAvailable: number | null;
  offset: number;
  showingAnswerFeedback: boolean;
  feedbackQuestionId: number | null;
  currentCorrectOptionIndex: number | null;
  lastAnswerWasCorrect: boolean | null;
  /** Local copy only; the server copy keeps the ids and they are fetched again. */
  questions?: QuestionItem[];
  /** The round's level line (`level.text`); omitted when it has none. */
  levelText?: string;
}

export interface CompletedSessionResult {
  totalQuestions: number;
  answeredQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  elapsedSeconds: number;
  /** Omitted for the full simulado. */
  mode?: RoundSessionMode;
}

/** Web local copy only: the answer sheet, so reopening a finished simulado still shows it. */
export interface CompletedSessionReview {
  questions: QuestionItem[];
  lastSubmitted: Record<string, string>;
  isCorrect: Record<string, boolean | null>;
  correctLetter: Record<string, string>;
}

export interface CompletedSessionSnapshot extends TrainingSessionSnapshotBase {
  completed: true;
  result: CompletedSessionResult;
  review?: CompletedSessionReview;
}

export type TrainingSessionSnapshot = InProgressSessionSnapshot | CompletedSessionSnapshot;

export interface TrainingSessionOverviewItem {
  discipline: string;
  subcategory: string;
  completed: boolean;
  answeredQuestions: number;
  totalQuestions: number;
  progress: number;
  sessionAt?: string;
}

export interface TrainingSessionsOverview {
  completedSessions: number;
  inProgressSessions: number;
  latestSession?: TrainingSessionOverviewItem;
}
