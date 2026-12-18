import { api } from "@/src/lib/api-client";
import { isJsonObject } from "@/src/lib/json";
import {
  ERROR_NOTEBOOK_PAGE_SIZE,
  type ErrorNotebookFilter,
  type ErrorNotebookGroup,
  type ErrorNotebookItem,
  type ErrorNotebookPage,
  type ErrorNotebookQuestion,
} from "@/src/modules/error-notebook/model/error-notebook-types";
import { normalizeQuestion } from "@/src/modules/training/model/training-parsers";

/** `GET /error-notebook`: one page under the filter, newest error first, plus the whole notebook's matérias. */
export async function fetchErrorNotebook(filter: ErrorNotebookFilter | null, page: number): Promise<ErrorNotebookPage> {
  const params = new URLSearchParams({ page: String(page), page_size: String(ERROR_NOTEBOOK_PAGE_SIZE) });
  if (filter?.discipline) params.set("discipline", filter.discipline);
  if (filter?.subcategory) params.set("subcategory", filter.subcategory);
  return parseErrorNotebookPage(await api.get<unknown>(`/error-notebook?${params}`), page);
}

/** `GET /error-notebook/{id}`: the question, the student's wrong letter and the correct one. */
export async function fetchErrorNotebookQuestion(questionId: number): Promise<ErrorNotebookQuestion> {
  return parseErrorNotebookQuestion(await api.get<unknown>(`/error-notebook/${questionId}`));
}

/** "Já aprendi": leaves the notebook and the spaced review. */
export async function markNotebookQuestionMastered(questionId: number): Promise<void> {
  await api.post(`/error-notebook/${questionId}/mastered`);
}

/** Undo of "Já aprendi": back to the notebook and the review. */
export async function unmarkNotebookQuestionMastered(questionId: number): Promise<void> {
  await api.delete(`/error-notebook/${questionId}/mastered`);
}

type JsonRecord = Record<string, unknown>;

function records(raw: unknown): JsonRecord[] {
  return Array.isArray(raw) ? raw.filter(isJsonObject) : [];
}

function text(raw: unknown): string {
  return typeof raw === "string" || typeof raw === "number" ? String(raw).trim() : "";
}

function int(raw: unknown): number {
  const value = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
  return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
}

function instant(raw: unknown): Date | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** `YYYY-MM-DD` as sent; null when missing or malformed. */
function dayKey(raw: unknown): string | null {
  const match = /^\d{4}-\d{2}-\d{2}/.exec(text(raw));
  return match ? match[0] : null;
}

function parseItem(row: JsonRecord): ErrorNotebookItem[] {
  const questionId = int(row.question_id);
  if (questionId === 0) return [];
  return [
    {
      questionId,
      statement: text(row.statement),
      discipline: text(row.discipline),
      subcategory: text(row.subcategory),
      tema: text(row.tema) || null,
      selectedLetter: text(row.selected_letter).toUpperCase(),
      wrongAt: instant(row.wrong_at),
      nextReview: dayKey(row.next_review),
    },
  ];
}

function parseGroup(row: JsonRecord): ErrorNotebookGroup[] {
  const subcategory = text(row.subcategory);
  const count = int(row.count);
  return subcategory && count > 0 ? [{ discipline: text(row.discipline), subcategory, count }] : [];
}

export function parseErrorNotebookPage(payload: unknown, requestedPage: number): ErrorNotebookPage {
  const root = isJsonObject(payload) ? payload : {};
  return {
    items: records(root.items).flatMap(parseItem),
    page: int(root.page) || requestedPage,
    pageSize: int(root.page_size) || ERROR_NOTEBOOK_PAGE_SIZE,
    total: int(root.total),
    groups: records(root.disciplines).flatMap(parseGroup),
  };
}

export function parseErrorNotebookQuestion(payload: unknown): ErrorNotebookQuestion {
  const root = isJsonObject(payload) ? payload : {};
  const row = isJsonObject(root.question) ? root.question : {};
  return {
    question: normalizeQuestion(row),
    selectedLetter: text(root.selected_letter).toUpperCase(),
    correctLetter: text(root.correct_letter).toUpperCase(),
    wrongAt: instant(root.wrong_at),
    nextReview: dayKey(root.next_review),
  };
}
