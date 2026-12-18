import { MENTORIA_HREF } from "@/src/modules/mentor/model/mentor-types";
import type { QuestionItem } from "@/src/modules/training/model/training-types";

/**
 * Caderno de erros (`GET /error-notebook*`): questions whose latest answer is
 * wrong and that the student has not marked as learned, as the app's screen.
 */

const ERROR_NOTEBOOK_PATH = "/caderno-de-erros";

/** Opened from the Mentoria or from Questões (Treino): the back arrow returns there. */
export type ErrorNotebookOrigin = "mentoria" | "treino";

/** What the list URL keeps: where it was opened from and the filter, so coming back restores both. */
export interface ErrorNotebookView {
  origin: ErrorNotebookOrigin;
  filter: ErrorNotebookFilter | null;
}

function viewQuery({ origin, filter }: ErrorNotebookView): string {
  const params = new URLSearchParams({ de: origin });
  if (filter) {
    params.set("materia", filter.subcategory);
    if (filter.discipline) params.set("area", filter.discipline);
  }
  return params.toString();
}

export function errorNotebookHref(view: ErrorNotebookView): string {
  return `${ERROR_NOTEBOOK_PATH}?${viewQuery(view)}`;
}

/** A question of the list; the list's view rides along for the way back. */
export function errorNotebookQuestionHref(questionId: number, view: ErrorNotebookView): string {
  return `${ERROR_NOTEBOOK_PATH}/${questionId}?${viewQuery(view)}`;
}

/** `?de=&materia=&area=`; unknown or missing origin is Treino. */
export function parseErrorNotebookView(params: { de?: string; materia?: string; area?: string }): ErrorNotebookView {
  const subcategory = params.materia?.trim() ?? "";
  return {
    origin: params.de === "mentoria" ? "mentoria" : "treino",
    filter: subcategory ? { discipline: params.area?.trim() ?? "", subcategory } : null,
  };
}

export function errorNotebookOriginHref(origin: ErrorNotebookOrigin): string {
  return origin === "mentoria" ? MENTORIA_HREF : "/treino";
}

/** Rows per `GET /error-notebook` page ("Carregar mais" asks for the next one). */
export const ERROR_NOTEBOOK_PAGE_SIZE = 20;

/**
 * The list filter: an area and matéria pair, as `disciplines` lists it (the
 * same matéria name may exist in two areas). Null shows the whole notebook.
 */
export interface ErrorNotebookFilter {
  discipline: string;
  subcategory: string;
}

/** One `disciplines` entry: the whole notebook's count for a matéria, filter ignored. */
export interface ErrorNotebookGroup extends ErrorNotebookFilter {
  count: number;
}

export interface ErrorNotebookItem {
  questionId: number;
  /** Short statement (about 160 chars, single line). */
  statement: string;
  discipline: string;
  subcategory: string;
  tema: string | null;
  selectedLetter: string;
  wrongAt: Date | null;
  /** Due day (`YYYY-MM-DD`, Brasília) of the spaced review; null when none is scheduled. */
  nextReview: string | null;
}

export interface ErrorNotebookPage {
  items: ErrorNotebookItem[];
  page: number;
  pageSize: number;
  /** Questions under the current filter. */
  total: number;
  groups: ErrorNotebookGroup[];
}

/** `GET /error-notebook/{id}`: the question as answered, without the answer key in the row. */
export interface ErrorNotebookQuestion {
  question: QuestionItem;
  selectedLetter: string;
  correctLetter: string;
  wrongAt: Date | null;
  nextReview: string | null;
}

export function sameNotebookFilter(a: ErrorNotebookFilter | null, b: ErrorNotebookFilter | null): boolean {
  return a === b || (a !== null && b !== null && a.discipline === b.discipline && a.subcategory === b.subcategory);
}

/** Short day of a moment on the Brasília calendar, the API's clock. */
const SHORT_DAY = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
/** Today's `YYYY-MM-DD` in Brasília. */
const DAY_KEY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });

/** "Errou em 17/12". */
export function wrongAtLabel(date: Date): string {
  return `Errou em ${SHORT_DAY.format(date)}`;
}

/** "Revisão hoje" when due (today or overdue), otherwise "Revisão em 19/12". */
export function nextReviewLabel(dayKey: string, now: Date = new Date()): string {
  if (dayKey <= DAY_KEY.format(now)) return "Revisão hoje";
  const [, month, day] = dayKey.split("-");
  return `Revisão em ${day}/${month}`;
}
