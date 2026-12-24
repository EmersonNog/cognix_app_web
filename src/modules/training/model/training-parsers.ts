import { isJsonObject } from "@/src/lib/json";
import type {
  CompletedSessionResult,
  CompletedSessionReview,
  OabArticle,
  QuestionAlternative,
  QuestionItem,
  QuestionProgress,
  QuestionRound,
  QuestionTemaItem,
  RoundSessionMode,
  SubcategoryItem,
  TrainingSessionSnapshot,
} from "@/src/modules/training/model/training-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ApiRecord = Record<string, any>;

export function normalizeSubcategoryItem(
  item: ApiRecord,
  fallbackDiscipline = "",
): SubcategoryItem {
  return {
    name: String(item.name ?? "").trim(),
    total: Number(item.total ?? 0),
    discipline: String(item.discipline ?? fallbackDiscipline).trim(),
  };
}

export function normalizeQuestion(
  row: ApiRecord,
  fallbackDiscipline = "",
  fallbackSubcategory = "",
): QuestionItem {
  const alternatives = extractAlternativesFromRow(row);

  return {
    id: Number(row.id ?? 0),
    statement: String(row.enunciado ?? row.statement ?? ""),
    alternatives,
    subcategory: String(row.subcategoria ?? row.subcategory ?? fallbackSubcategory),
    discipline: String(row.disciplina ?? row.discipline ?? fallbackDiscipline),
    year: row.ano ?? row.year ? Number(row.ano ?? row.year) : undefined,
    alternativesIntroduction: optionalText(row.introducao_alternativas ?? row.alternativesIntroduction),
    answerKey: extractAnswerKey(row.gabarito ?? row.answerKey, alternatives),
    tip: optionalText(row.dica ?? row.tip),
    source: optionalText(row.fonte ?? row.source),
  };
}

export function parseQuestionProgress(payload: ApiRecord): QuestionProgress {
  return {
    total: nonNegativeInt(payload.total) ?? 0,
    answered: nonNegativeInt(payload.answered) ?? 0,
    wrong: nonNegativeInt(payload.wrong) ?? 0,
  };
}

export function parseQuestionTemas(payload: ApiRecord): QuestionTemaItem[] {
  if (!Array.isArray(payload.items)) return [];
  return payload.items
    .filter(isApiRecord)
    .map((row) => ({
      name: String(row.name ?? "").trim(),
      total: nonNegativeInt(row.total) ?? 0,
      answered: nonNegativeInt(row.answered) ?? 0,
      wrong: nonNegativeInt(row.wrong) ?? 0,
      pct: nonNegativeInt(row.pct) ?? null,
    }))
    .filter((item) => item.name.length > 0);
}

/** `GET /questions/articles`: empty until the list has been legally reviewed. */
export function parseOabArticles(payload: ApiRecord): OabArticle[] {
  if (!Array.isArray(payload.items)) return [];
  return payload.items
    .filter(isApiRecord)
    .map((row) => ({
      norma: String(row.norma ?? "").trim(),
      artigo: String(row.artigo ?? "").trim(),
      questoes: nonNegativeInt(row.questoes) ?? 0,
    }))
    .filter((item) => item.norma.length > 0 && item.artigo.length > 0);
}

export function parseQuestionRound(
  payload: ApiRecord,
  fallback: { mode: "new" | "review"; size: number; discipline: string; subcategory: string },
): QuestionRound {
  const items = Array.isArray(payload.items)
    ? payload.items
        .filter(isApiRecord)
        .map((row) => normalizeQuestion(row, fallback.discipline, fallback.subcategory))
    : [];
  return {
    items,
    mode: payload.mode === "review" ? "review" : payload.mode === "new" ? "new" : fallback.mode,
    size: nonNegativeInt(payload.size) ?? fallback.size,
    remaining: nonNegativeInt(payload.remaining) ?? 0,
    total: nonNegativeInt(payload.total) ?? 0,
    levelText: isApiRecord(payload.level) ? (optionalText(payload.level.text) ?? null) : null,
  };
}

/**
 * A saved session (local or `GET /sessions`), or null when it is not one the
 * web can resume: older web snapshots had no `questionIds` and are dropped.
 */
export function parseTrainingSessionSnapshot(raw: unknown): TrainingSessionSnapshot | null {
  if (!isApiRecord(raw)) return null;
  const discipline = optionalText(raw.discipline);
  const subcategory = optionalText(raw.subcategory);
  if (!discipline || !subcategory) return null;

  const mode = parseRoundMode(raw.mode);
  const roundSize = nonNegativeInt(raw.roundSize);
  const temas: string[] = Array.isArray(raw.temas)
    ? raw.temas.map((tema: unknown) => String(tema ?? "").trim()).filter(Boolean)
    : [];
  const base = {
    stateVersion: nonNegativeInt(raw.stateVersion) ?? 1,
    discipline,
    subcategory,
    savedAt: nonNegativeInt(raw.savedAt) ?? 0,
    ...(mode ? { mode } : {}),
    ...(mode && roundSize ? { roundSize } : {}),
    ...(mode && temas.length > 0 ? { temas } : {}),
  };

  if (raw.completed === true) {
    const result = parseCompletedResult(raw.result);
    if (!result) return null;
    const review = parseCompletedReview(raw.review, discipline, subcategory);
    return { ...base, completed: true, result, ...(review ? { review } : {}) };
  }

  if (!Array.isArray(raw.questionIds)) return null;
  const questionIds = raw.questionIds
    .map((id: unknown) => nonNegativeInt(id))
    .filter((id: number | undefined): id is number => id !== undefined && id > 0);
  const levelText = optionalText(raw.levelText);
  const questions: QuestionItem[] | undefined = Array.isArray(raw.questions)
    ? raw.questions.filter(isApiRecord).map((row: ApiRecord) => normalizeQuestion(row, discipline, subcategory))
    : undefined;

  return {
    ...base,
    completed: false,
    currentIndex: nonNegativeInt(raw.currentIndex) ?? 0,
    questionIds,
    selections: parseNumberRecord(raw.selections),
    lastSubmitted: parseLetterRecord(raw.lastSubmitted),
    isCorrect: parseCorrectRecord(raw.isCorrect),
    correctOptionIndexByQuestionId: parseNumberRecord(raw.correctOptionIndexByQuestionId),
    elapsedSeconds: nonNegativeInt(raw.elapsedSeconds) ?? 0,
    paused: raw.paused === true,
    totalAvailable: nonNegativeInt(raw.totalAvailable) ?? null,
    offset: nonNegativeInt(raw.offset) ?? 0,
    showingAnswerFeedback: raw.showingAnswerFeedback === true,
    feedbackQuestionId: nonNegativeInt(raw.feedbackQuestionId) ?? null,
    currentCorrectOptionIndex: nonNegativeInt(raw.currentCorrectOptionIndex) ?? null,
    lastAnswerWasCorrect: typeof raw.lastAnswerWasCorrect === "boolean" ? raw.lastAnswerWasCorrect : null,
    ...(questions && questions.length > 0 ? { questions } : {}),
    ...(levelText ? { levelText } : {}),
  };
}

function parseCompletedResult(raw: unknown): CompletedSessionResult | null {
  if (!isApiRecord(raw)) return null;
  const totalQuestions = nonNegativeInt(raw.totalQuestions);
  const answeredQuestions = nonNegativeInt(raw.answeredQuestions);
  const correctAnswers = nonNegativeInt(raw.correctAnswers);
  const wrongAnswers = nonNegativeInt(raw.wrongAnswers);
  const elapsedSeconds = nonNegativeInt(raw.elapsedSeconds);
  if (
    totalQuestions === undefined ||
    answeredQuestions === undefined ||
    correctAnswers === undefined ||
    wrongAnswers === undefined ||
    elapsedSeconds === undefined
  ) {
    return null;
  }
  const mode = parseRoundMode(raw.mode);
  return {
    totalQuestions,
    answeredQuestions,
    correctAnswers,
    wrongAnswers,
    elapsedSeconds,
    ...(mode ? { mode } : {}),
  };
}

function parseCompletedReview(
  raw: unknown,
  discipline: string,
  subcategory: string,
): CompletedSessionReview | null {
  if (!isApiRecord(raw) || !Array.isArray(raw.questions)) return null;
  const questions: QuestionItem[] = raw.questions
    .filter(isApiRecord)
    .map((row: ApiRecord) => normalizeQuestion(row, discipline, subcategory));
  if (questions.length === 0) return null;
  return {
    questions,
    lastSubmitted: parseLetterRecord(raw.lastSubmitted),
    isCorrect: parseCorrectRecord(raw.isCorrect),
    correctLetter: parseLetterRecord(raw.correctLetter),
  };
}

function parseRoundMode(raw: unknown): RoundSessionMode | undefined {
  const value = String(raw ?? "").trim().toLowerCase();
  return value === "round" || value === "review" || value === "checkpoint" ? value : undefined;
}

function parseNumberRecord(raw: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  if (!isApiRecord(raw)) return result;
  Object.entries(raw).forEach(([key, value]) => {
    const number = nonNegativeInt(value);
    if (QUESTION_ID_KEY.test(key) && number !== undefined) result[key] = number;
  });
  return result;
}

function parseLetterRecord(raw: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (!isApiRecord(raw)) return result;
  Object.entries(raw).forEach(([key, value]) => {
    const letter = optionalText(value)?.toUpperCase();
    if (QUESTION_ID_KEY.test(key) && letter) result[key] = letter;
  });
  return result;
}

function parseCorrectRecord(raw: unknown): Record<string, boolean | null> {
  const result: Record<string, boolean | null> = {};
  if (!isApiRecord(raw)) return result;
  Object.entries(raw).forEach(([key, value]) => {
    if (!QUESTION_ID_KEY.test(key)) return;
    const text = String(value).toLowerCase();
    result[key] = text === "true" ? true : text === "false" ? false : null;
  });
  return result;
}

/** Snapshot maps are keyed by question id ("123"). */
const QUESTION_ID_KEY = /^[1-9]\d*$/;

/** JSON objects (src/lib/json.ts), read with the parsers' loose field access. */
export function isApiRecord(value: unknown): value is ApiRecord {
  return isJsonObject(value);
}

export function nonNegativeInt(raw: unknown): number | undefined {
  if (raw === null || raw === undefined || raw === "" || typeof raw === "boolean") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? Math.trunc(value) : undefined;
}

function extractAlternativesFromRow(row: ApiRecord): QuestionAlternative[] {
  const keyed = ["a", "b", "c", "d", "e"]
    .map((key) => ({
      letter: key.toUpperCase(),
      text: optionalText(row[`alternativa_${key}`]) ?? "",
      fileUrl: optionalText(row[`alternativa_${key}_arquivo`]),
    }))
    .filter((alt) => alt.text.length > 0 || alt.fileUrl);

  if (keyed.length > 0) return keyed;

  if (Array.isArray(row.alternatives)) {
    const parsed = parseStructuredAlternatives(row.alternatives);
    if (parsed.length > 0) return parsed;
  }

  return parseAlternatives(String(row.alternativas ?? ""));
}

function parseAlternatives(raw: string): QuestionAlternative[] {
  const text = raw.trim();
  if (!text) return [];

  try {
    const decoded = JSON.parse(text);
    if (Array.isArray(decoded)) {
      return parseStructuredAlternatives(decoded);
    }
    if (decoded && typeof decoded === "object") {
      const parsed = Object.entries(decoded).map(([key, value], index) => ({
        letter: normalizeAlternativeLetter(key) ?? letterFromIndex(index),
        text: String(value ?? "").trim(),
      }));
      return parsed
        .filter((item) => item.text.length > 0)
        .sort((a, b) => a.letter.localeCompare(b.letter));
    }
  } catch {
    // Segue para os formatos textuais legados.
  }

  const byLine = text.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  if (byLine.length > 1) return buildIndexedAlternatives(byLine);

  const bySemicolon = text.split(";").map((item) => item.trim()).filter(Boolean);
  if (bySemicolon.length > 1) return buildIndexedAlternatives(bySemicolon);

  const normalized = text.replace(/\s+/g, " ").trim();
  const optionRegex = /([A-E])\s*[\).:\-]\s*(.*?)(?=\s+[A-E]\s*[\).:\-]\s*|$)/gi;
  const matches = [...normalized.matchAll(optionRegex)];
  if (matches.length > 1) {
    return matches
      .map((match) => ({
        letter: normalizeAlternativeLetter(match[1]) ?? "A",
        text: String(match[2] ?? "").trim(),
      }))
      .filter((item) => item.text.length > 0);
  }

  return buildIndexedAlternatives([text]);
}

function parseStructuredAlternatives(raw: unknown[]): QuestionAlternative[] {
  const parsed: QuestionAlternative[] = [];

  raw.forEach((item, index) => {
    if (item && typeof item === "object" && !Array.isArray(item)) {
      const row = item as ApiRecord;
      const letter = normalizeAlternativeLetter(row.letter ?? row.id ?? row.key ?? row.label) ?? letterFromIndex(index);
      const text = optionalText(row.text ?? row.value ?? row.content) ?? "";
      const fileUrl = optionalText(row.fileUrl ?? row.file_url ?? row.arquivo ?? row.url);
      if (text.length > 0 || fileUrl) {
        parsed.push({ letter, text, fileUrl });
      }
      return;
    }

    const text = String(item ?? "").trim();
    if (text.length > 0) {
      parsed.push({ letter: letterFromIndex(index), text });
    }
  });

  return parsed;
}

function extractAnswerKey(
  raw: unknown,
  alternatives: QuestionAlternative[],
): string | undefined {
  const value = optionalText(raw);
  if (!value) return undefined;

  const direct = normalizeAlternativeLetter(value);
  if (direct) return direct;

  const numeric = Number(value);
  if (Number.isInteger(numeric) && numeric > 0 && numeric <= 26) {
    return String.fromCharCode(64 + numeric);
  }

  const letterMatch = /(?:alternativa|opcao|option)?\s*([A-Z])(?:\b|[\).:\-])/i.exec(value);
  const matchedLetter = normalizeAlternativeLetter(letterMatch?.[1]);
  if (matchedLetter) return matchedLetter;

  const normalizedAnswer = normalizeComparableText(value);
  return alternatives.find((alternative) => {
    return normalizeComparableText(alternative.text) === normalizedAnswer;
  })?.letter;
}

function buildIndexedAlternatives(values: string[]): QuestionAlternative[] {
  return values.map((text, index) => ({ letter: letterFromIndex(index), text }));
}

function letterFromIndex(index: number): string {
  const normalizedIndex = Math.min(Math.max(index, 0), 25);
  return String.fromCharCode(65 + normalizedIndex);
}

function normalizeAlternativeLetter(raw: unknown): string | undefined {
  const value = optionalText(raw)?.toUpperCase();
  if (!value) return undefined;
  if (value.length === 1 && /^[A-Z]$/.test(value)) return value;
  return /\b([A-Z])\b/.exec(value)?.[1];
}

function normalizeComparableText(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

function optionalText(raw: unknown): string | undefined {
  const value = raw?.toString().trim();
  return value ? value : undefined;
}
