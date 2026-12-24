import { MENTORIA_HREF } from "@/src/modules/mentor/model/mentor-types";
import type { QuestionItem } from "@/src/modules/training/model/training-types";

/**
 * Simulado OAB (`/oab/simulados/*`): the 1st-phase mock exam as FGV applies it
 * (whole, or a shorter one on the student's difficulties; no right/wrong until
 * delivery), and the score forecast of the Mentoria. Only for students whose
 * exam is OAB. Question count and time always come from the API.
 */

export const OAB_MOCK_HREF = "/treino/simulado-oab";
export const OAB_MOCK_EXAM_HREF = `${OAB_MOCK_HREF}/prova`;

export function oabMockResultHref(id: number): string {
  return `${OAB_MOCK_HREF}/resultado/${id}`;
}

/** Opened from Questões (Treino) or from the Mentoria: the back arrow returns there. */
export type OabMockOrigin = "treino" | "mentoria";

export function parseOabMockOrigin(raw: string | undefined): OabMockOrigin {
  return raw === "mentoria" ? "mentoria" : "treino";
}

export function oabMockHomeHref(origin: OabMockOrigin): string {
  return origin === "mentoria" ? `${OAB_MOCK_HREF}?de=mentoria` : OAB_MOCK_HREF;
}

export function oabMockOriginHref(origin: OabMockOrigin): string {
  return origin === "mentoria" ? MENTORIA_HREF : "/treino";
}

/**
 * Misto (drawn per matéria in the official counts), a whole past exam in its
 * original order, or fewer questions on the matérias with the most to gain.
 */
export type OabMockKind = "mixed" | "past_exam" | "focused";

/** One matéria of the FGV blueprint, in exam order, with its question count. */
export interface OabBlueprintSubject {
  name: string;
  count: number;
}

/** The official exam as the API defines it (one constant there; never hard-coded here). */
export interface OabBlueprint {
  totalQuestions: number;
  passMark: number;
  timeLimitSeconds: number;
  subjects: OabBlueprintSubject[];
}

/**
 * Who may start one: subscribers always; others only the free first one
 * (any status counts, abandoned too). `canStart` is also false while one is in progress.
 */
export interface OabMockAccess {
  hasFullAccess: boolean;
  freeAvailable: boolean;
  canStart: boolean;
}

/** The simulado in progress, as listed on the home (resume or abandon). */
export interface OabMockInProgress {
  id: number;
  title: string;
  totalQuestions: number;
  answeredCount: number;
  flaggedCount: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  updatedAt: Date | null;
}

/** The simulado on the student's difficulties, before starting it (home and Mentoria). */
export interface OabFocusedMock {
  /** False without enough answers: `text` says what is missing. */
  available: boolean;
  totalQuestions: number;
  timeLimitSeconds: number;
  /** Matérias with the most to gain. */
  subjects: string[];
  text: string;
}

/** `GET /oab/simulados`, `/past-exams` and `/history` together: everything the home shows. */
export interface OabMockHome {
  blueprint: OabBlueprint;
  access: OabMockAccess;
  inProgress: OabMockInProgress | null;
  /** Null when the API does not send it (older version). */
  focused: OabFocusedMock | null;
  pastExams: OabPastExam[];
  history: OabMockHistoryItem[];
}

/** A past exam with every question in the bank: `examLabel` is the key to start it, `title` the name to show. */
export interface OabPastExam {
  examLabel: string;
  title: string;
  year: number | null;
  questionCount: number;
}

/** One question of the simulado: never carries the answer key while in progress. */
export interface OabMockQuestion {
  /** 1-based position in the exam. */
  number: number;
  question: QuestionItem;
}

/** The simulado in progress, as the server keeps it (any device resumes it). */
export interface OabMockExam {
  id: number;
  title: string;
  questions: OabMockQuestion[];
  /** Question id → marked letter. */
  answers: Record<number, string>;
  /** Question ids marked "para revisar". */
  flagged: number[];
  elapsedSeconds: number;
  limitSeconds: number;
}

/**
 * `GET /current` (and every autosave) may find the time already over: the
 * server delivered it, so the result opens instead.
 */
export type OabMockCurrent = { status: "in_progress"; exam: OabMockExam } | { status: "finished"; id: number };

/** One matéria in the result: hits out of the questions it had in this simulado. */
export interface OabMockSubjectScore {
  subject: string;
  /** The edital's count for the matéria. */
  officialCount: number;
  total: number;
  correct: number;
  /** Accuracy in the 90 days before the simulado; null without enough answers or outside the focused one. */
  beforePercent: number | null;
}

/** The last one delivered before this, in the same format; `text` is "6 acertos a mais que no simulado anterior". */
export interface OabMockPrevious {
  id: number;
  text: string;
}

/** One question of the result review: the marked letter (null = em branco) and the correct one. */
export interface OabMockReviewItem {
  number: number;
  question: QuestionItem;
  selectedLetter: string | null;
  correctLetter: string;
  isCorrect: boolean;
  flagged: boolean;
}

export interface OabMockResult {
  id: number;
  title: string;
  correctCount: number;
  total: number;
  blankCount: number;
  /** Null for the focused one: it is not the whole exam, so it neither passes nor fails. */
  passMark: number | null;
  passed: boolean | null;
  /** "Aprovado na 1ª fase (40+)", "Faltaram 5 acertos" or "Você acertou 18 de 40 (45%)", as the API words it. */
  verdict: string;
  elapsedSeconds: number;
  finishedAt: Date | null;
  /** Delivered by the clock, not by the student. */
  autoSubmitted: boolean;
  previous: OabMockPrevious | null;
  subjects: OabMockSubjectScore[];
  review: OabMockReviewItem[];
  /** Null for non-subscribers (the forecast is part of the Mentoria). */
  forecast: OabForecast | null;
}

/** One delivered simulado of the history. */
export interface OabMockHistoryItem {
  id: number;
  title: string;
  finishedAt: Date | null;
  elapsedSeconds: number;
  correctCount: number;
  total: number;
  /** Null for the focused one. */
  passed: boolean | null;
}

/** One matéria that weighs most to raise the score: official count × (1 − accuracy). */
export interface OabForecastSubject {
  subject: string;
  officialCount: number;
  /** Estimated accuracy, 0–100. */
  accuracy: number;
}

/**
 * "Hoje você faria entre 38 e 46 acertos. Precisa de 40.": an ~80% range from
 * the last 90 days of answers; or what is still missing to estimate it. The
 * sentences come from the API so app and web say the same.
 */
export type OabForecast =
  | {
      status: "ready";
      low: number;
      high: number;
      expected: number;
      passMark: number;
      text: string;
      /** "3 acertos a mais que há 30 dias"; null without enough data back then. */
      trendText: string | null;
      focus: OabForecastSubject[];
      disclaimer: string;
    }
  | {
      status: "insufficient_data";
      text: string;
      missingAnswers: number;
      missingWeight: number;
      suggestedSubjects: string[];
      disclaimer: string;
    };

/** The mode choice. */
export const OAB_MOCK_KIND_LABELS: Record<OabMockKind, string> = {
  mixed: "Simulado misto",
  past_exam: "Prova anterior",
  focused: "Nas suas dificuldades",
};

/** `H:MM:SS` of the exam clock (always with hours: every simulado runs for more than one). */
export function formatExamClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return `${hours}:${mm}:${ss}`;
}

/** "2h 14min", "38min" for the time spent. */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.max(0, Math.round(totalSeconds / 60));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}min`;
  return rest === 0 ? `${hours}h` : `${hours}h ${String(rest).padStart(2, "0")}min`;
}

/** "18 de dezembro de 2026". */
export function formatMockDate(date: Date | null): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" }).format(date);
}
