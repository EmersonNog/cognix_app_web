import { ApiError, api } from "@/src/lib/api-client";
import { isJsonObject } from "@/src/lib/json";
import type {
  OabBlueprint,
  OabFocusedMock,
  OabForecast,
  OabMockAccess,
  OabMockCurrent,
  OabMockHistoryItem,
  OabMockHome,
  OabMockInProgress,
  OabMockKind,
  OabMockPrevious,
  OabMockResult,
  OabPastExam,
} from "@/src/modules/oab-mock/model/oab-mock-types";
import { normalizeQuestion } from "@/src/modules/training/model/training-parsers";

const BASE = "/oab/simulados";

/** 403 `oab_only`: the student's exam is not the OAB. */
export function isOabOnlyError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 403 && err.code === "oab_only";
}

/**
 * Home of the feature: `GET /oab/simulados` (blueprint, access, in progress,
 * the one on the difficulties), the past exams and the history, in parallel.
 */
export async function fetchOabMockHome(): Promise<OabMockHome> {
  const [overview, past, history] = await Promise.all([
    api.get<unknown>(BASE),
    api.get<unknown>(`${BASE}/past-exams`),
    api.get<unknown>(`${BASE}/history`),
  ]);
  const root = record(overview);
  const blueprint = parseBlueprint(root.blueprint);
  return {
    blueprint,
    access: parseAccess(root.access),
    inProgress: parseInProgress(root.in_progress, blueprint),
    focused: parseOabFocusedMock(root.focused),
    pastExams: records(record(past).items).flatMap(parsePastExam),
    history: records(record(history).items).flatMap(parseHistoryItem),
  };
}

/** `POST /oab/simulados`: 201 with the new exam (the exam screen loads it again from `/current`). */
export async function startOabMock(kind: OabMockKind, examLabel: string | null): Promise<void> {
  await api.post(BASE, kind === "past_exam" ? { kind, exam_label: examLabel } : { kind });
}

/** `GET /current`: null when there is none (404 `no_mock_exam_in_progress`). */
export async function fetchCurrentOabMock(): Promise<OabMockCurrent | null> {
  try {
    return parseCurrent(await api.get<unknown>(`${BASE}/current`));
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

/** Partial autosave: `null` erases an answer; the server merges and never turns the clock back. */
export interface OabMockProgress {
  answers?: Record<number, string | null>;
  flagged?: Record<number, boolean>;
  elapsedSeconds: number;
}

function progressBody(progress: OabMockProgress) {
  return {
    ...(progress.answers && Object.keys(progress.answers).length > 0 ? { answers: progress.answers } : {}),
    ...(progress.flagged && Object.keys(progress.flagged).length > 0 ? { flagged: progress.flagged } : {}),
    elapsed_seconds: Math.max(0, Math.floor(progress.elapsedSeconds)),
  };
}

/**
 * `PATCH /{id}`: saves marks and banks the clock. Answers whether the exam
 * is still running: out of time, the server delivers it in the same request.
 */
export async function saveOabMockProgress(id: number, progress: OabMockProgress): Promise<{ finished: boolean }> {
  const root = record(await api.patch<unknown>(`${BASE}/${id}`, progressBody(progress)));
  return { finished: text(root.status) === "finished" };
}

/** `POST /{id}/submit` with the last marks; idempotent (already delivered answers the same result). */
export async function submitOabMock(id: number, progress: OabMockProgress): Promise<OabMockResult> {
  return parseResult(await api.post<unknown>(`${BASE}/${id}/submit`, progressBody(progress)));
}

/** `GET /{id}/result`: 404 missing/abandoned, 409 still in progress. */
export async function fetchOabMockResult(id: number): Promise<OabMockResult> {
  return parseResult(await api.get<unknown>(`${BASE}/${id}/result`));
}

/** `POST /{id}/abandon`: the answers never reach the history. */
export async function abandonOabMock(id: number): Promise<void> {
  await api.post(`${BASE}/${id}/abandon`);
}

type JsonRecord = Record<string, unknown>;

function record(raw: unknown): JsonRecord {
  return isJsonObject(raw) ? raw : {};
}

function records(raw: unknown): JsonRecord[] {
  return Array.isArray(raw) ? raw.filter(isJsonObject) : [];
}

function text(raw: unknown): string {
  return typeof raw === "string" || typeof raw === "number" ? String(raw).trim() : "";
}

function optionalInt(raw: unknown): number | null {
  const value = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
  return Number.isFinite(value) ? Math.round(value) : null;
}

function int(raw: unknown): number {
  return Math.max(0, optionalInt(raw) ?? 0);
}

function instant(raw: unknown): Date | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

function letter(raw: unknown): string | null {
  const value = text(raw).toUpperCase();
  return /^[A-E]$/.test(value) ? value : null;
}

function parseTitle(root: JsonRecord): string {
  return text(root.title) || text(root.exam_label) || "Simulado OAB";
}

function parseBlueprint(raw: unknown): OabBlueprint {
  const root = record(raw);
  return {
    totalQuestions: int(root.total_questions) || 80,
    passMark: int(root.pass_mark) || 40,
    timeLimitSeconds: int(root.time_limit_seconds) || 5 * 60 * 60,
    subjects: records(root.subjects).flatMap((item) => {
      const name = text(item.name);
      return name ? [{ name, count: int(item.count) }] : [];
    }),
  };
}

function parseAccess(raw: unknown): OabMockAccess {
  const root = record(raw);
  return {
    hasFullAccess: root.has_full_access === true,
    freeAvailable: root.free_available === true,
    canStart: root.can_start === true,
  };
}

/** An API that does not send the total yet only has whole exams: the blueprint's count. */
function parseInProgress(raw: unknown, blueprint: OabBlueprint): OabMockInProgress | null {
  if (!isJsonObject(raw)) return null;
  const id = int(raw.id);
  if (id === 0) return null;
  return {
    id,
    title: parseTitle(raw),
    totalQuestions: int(raw.total_questions) || blueprint.totalQuestions,
    answeredCount: int(raw.answered_count),
    flaggedCount: int(raw.flagged_count),
    elapsedSeconds: int(raw.elapsed_seconds),
    remainingSeconds: int(raw.remaining_seconds),
    updatedAt: instant(raw.updated_at),
  };
}

function parsePastExam(item: JsonRecord): OabPastExam[] {
  const examLabel = text(item.exam_label);
  if (!examLabel) return [];
  return [
    {
      examLabel,
      title: text(item.title) || examLabel,
      year: optionalInt(item.year),
      questionCount: int(item.question_count),
    },
  ];
}

function parseHistoryItem(item: JsonRecord): OabMockHistoryItem[] {
  const id = int(item.id);
  if (id === 0) return [];
  return [
    {
      id,
      title: parseTitle(item),
      finishedAt: instant(item.finished_at),
      elapsedSeconds: int(item.elapsed_seconds),
      correctCount: int(item.correct_count),
      total: int(item.total),
      passed: typeof item.passed === "boolean" ? item.passed : null,
    },
  ];
}

function parseCurrent(payload: unknown): OabMockCurrent | null {
  const root = record(payload);
  const id = int(root.id);
  if (id === 0) return null;
  if (text(root.status) === "finished") return { status: "finished", id };
  const limitSeconds = int(root.time_limit_seconds);
  // Without its limit the clock would deliver it at once.
  if (limitSeconds === 0) throw new Error("Invalid OAB mock exam");
  const answers: Record<number, string> = {};
  for (const [key, value] of Object.entries(record(root.answers))) {
    const questionId = optionalInt(key);
    const marked = letter(value);
    if (questionId !== null && marked) answers[questionId] = marked;
  }
  return {
    status: "in_progress",
    exam: {
      id,
      title: parseTitle(root),
      questions: records(root.questions).flatMap((item, index) => {
        const question = normalizeQuestion(record(item.question));
        if (question.id <= 0) return [];
        return [{ number: int(item.number) || index + 1, question }];
      }),
      answers,
      flagged: (Array.isArray(root.flagged) ? root.flagged : []).flatMap((raw) => {
        const questionId = optionalInt(raw);
        return questionId !== null && questionId > 0 ? [questionId] : [];
      }),
      elapsedSeconds: int(root.elapsed_seconds),
      limitSeconds,
    },
  };
}

function parsePrevious(raw: unknown): OabMockPrevious | null {
  const previous = record(raw);
  const id = int(previous.id);
  const sentence = text(previous.text);
  return id > 0 && sentence ? { id, text: sentence } : null;
}

/** The "Nas suas dificuldades" block of the home and of `GET /mentor/exam-plan`; null when absent. */
export function parseOabFocusedMock(raw: unknown): OabFocusedMock | null {
  const focused = record(raw);
  const sentence = text(focused.text);
  if (!sentence) return null;
  return {
    available: focused.available === true,
    totalQuestions: int(focused.total_questions),
    timeLimitSeconds: int(focused.time_limit_seconds),
    subjects: (Array.isArray(focused.subjects) ? focused.subjects : []).map(text).filter(Boolean),
    text: sentence,
  };
}

function parseResult(payload: unknown): OabMockResult {
  const root = record(payload);
  const id = int(root.id);
  if (id === 0) throw new Error("Invalid OAB mock result");
  return {
    id,
    title: parseTitle(root),
    correctCount: int(root.correct_count),
    total: int(root.total),
    blankCount: int(root.blank_count),
    passMark: optionalInt(root.pass_mark),
    passed: typeof root.passed === "boolean" ? root.passed : null,
    verdict: text(root.verdict),
    elapsedSeconds: int(root.elapsed_seconds),
    finishedAt: instant(root.finished_at),
    autoSubmitted: root.auto_submitted === true,
    previous: parsePrevious(root.previous),
    subjects: records(root.subjects).flatMap((item) => {
      const subject = text(item.subject);
      if (!subject) return [];
      return [
        {
          subject,
          officialCount: int(item.official_count),
          total: int(item.total),
          correct: int(item.correct),
          beforePercent: optionalInt(item.before_percent),
        },
      ];
    }),
    review: records(root.questions).flatMap((item, index) => {
      const question = normalizeQuestion(record(item.question));
      if (question.id <= 0) return [];
      return [
        {
          number: int(item.number) || index + 1,
          question,
          selectedLetter: letter(item.selected_letter),
          correctLetter: letter(item.correct_letter) ?? "",
          isCorrect: item.is_correct === true,
          flagged: item.flagged === true,
        },
      ];
    }),
    forecast: parseOabForecast(root.forecast),
  };
}

/** The forecast block of `GET /mentor/today` (`oab_forecast`) and of the result; null when absent or unknown. */
export function parseOabForecast(raw: unknown): OabForecast | null {
  if (!isJsonObject(raw)) return null;
  const status = text(raw.status);
  const disclaimer = text(raw.disclaimer) || "Estimativa a partir das suas respostas; não é garantia.";
  if (status === "ready") {
    const low = int(raw.low);
    const high = Math.max(low, int(raw.high));
    const passMark = int(raw.pass_mark) || 40;
    return {
      status: "ready",
      low,
      high,
      expected: int(raw.expected),
      passMark,
      text: text(raw.text) || `Hoje você faria entre ${low} e ${high} acertos. Precisa de ${passMark}.`,
      trendText: text(record(raw.trend).text) || null,
      focus: records(raw.focus)
        .flatMap((item) => {
          const subject = text(item.subject);
          return subject
            ? [{ subject, officialCount: int(item.official_count), accuracy: Math.min(100, int(item.accuracy)) }]
            : [];
        })
        .slice(0, 3),
      disclaimer,
    };
  }
  if (status === "insufficient_data") {
    const missingAnswers = int(raw.missing_answers);
    return {
      status: "insufficient_data",
      text: text(raw.text) || `Para prever sua nota, faltam ${missingAnswers} questões.`,
      missingAnswers,
      missingWeight: int(raw.missing_weight),
      suggestedSubjects: (Array.isArray(raw.suggested_subjects) ? raw.suggested_subjects : []).map(text).filter(Boolean),
      disclaimer,
    };
  }
  return null;
}
