import { api } from "@/src/lib/api-client";
import {
  normalizeQuestion,
  normalizeSubcategoryItem,
  parseOabArticles,
  parseQuestionProgress,
  parseQuestionRound,
  parseQuestionTemas,
} from "@/src/modules/training/model/training-parsers";
import type {
  AttemptPayload,
  AttemptResult,
  OabArticle,
  QuestionItem,
  QuestionProgress,
  QuestionReportPayload,
  QuestionReportResult,
  QuestionRound,
  QuestionTemaItem,
  QuestionsPage,
  SubcategoryItem,
  TrailSessionSource,
} from "@/src/modules/training/model/training-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ApiRecord = Record<string, any>;

/** Largest page `GET /questions` serves. */
const QUESTIONS_PAGE_SIZE = 200;
/** Ids per `GET /questions/by_ids` request, to keep URLs short. */
const BY_IDS_CHUNK = 200;

export function fetchSubcategories(discipline: string): Promise<SubcategoryItem[]> {
  const params = new URLSearchParams({ discipline });
  return api
    .get<{ items: ApiRecord[] }>(`/questions/subcategories?${params}`)
    .then((res) => (res.items ?? [])
      .map((item) => normalizeSubcategoryItem(item, discipline))
      .filter((item) => item.name.length > 0));
}

export function fetchDisciplines(): Promise<string[]> {
  return api
    .get<{ items: string[] }>("/questions/disciplines")
    .then((res) => (res.items ?? [])
      .map((item) => String(item).trim())
      .filter(Boolean));
}

export function fetchQuestions(
  disciplina: string,
  subcategoria: string,
  limit = 10,
  offset = 0,
): Promise<QuestionsPage> {
  const params = new URLSearchParams({
    subject: disciplina,
    subcategory: subcategoria,
    limit: String(limit),
    offset: String(offset),
    include_total: "true",
  });

  return api
    .get<{ items: ApiRecord[]; limit: number; offset: number; total?: number }>(`/questions?${params}`)
    .then((res) => ({
      items: (res.items ?? []).map((row) => normalizeQuestion(row, disciplina, subcategoria)),
      limit: res.limit,
      offset: res.offset,
      total: res.total,
    }));
}

/** Every question of a subcategory (full simulado): first page, then the rest in parallel. */
export async function fetchAllQuestions(discipline: string, subcategory: string): Promise<QuestionItem[]> {
  const first = await fetchQuestions(discipline, subcategory, QUESTIONS_PAGE_SIZE, 0);
  const total = first.total ?? first.items.length;
  const offsets: number[] = [];
  for (let offset = QUESTIONS_PAGE_SIZE; offset < total; offset += QUESTIONS_PAGE_SIZE) offsets.push(offset);
  const rest = await Promise.all(
    offsets.map((offset) => fetchQuestions(discipline, subcategory, QUESTIONS_PAGE_SIZE, offset)),
  );
  const seen = new Set<number>();
  return [first, ...rest]
    .flatMap((page) => page.items)
    .filter((question) => !seen.has(question.id) && seen.add(question.id));
}

/** Questions in the order of `ids` (missing ones are skipped). */
export async function fetchQuestionsByIds(
  ids: number[],
  discipline: string,
  subcategory: string,
): Promise<QuestionItem[]> {
  const chunks: number[][] = [];
  for (let start = 0; start < ids.length; start += BY_IDS_CHUNK) chunks.push(ids.slice(start, start + BY_IDS_CHUNK));
  const pages = await Promise.all(
    chunks.map((chunk) =>
      api.get<{ items?: ApiRecord[] }>(`/questions/by_ids?${new URLSearchParams({ ids: chunk.join(",") })}`),
    ),
  );
  return pages.flatMap((page) => (page.items ?? []).map((row) => normalizeQuestion(row, discipline, subcategory)));
}

/** Query of a subcategory, narrowed to some assuntos (repeated `tema`) when given. */
function subcategoryQuery(discipline: string, subcategory: string, temas: string[]): URLSearchParams {
  const params = new URLSearchParams({ discipline, subcategory });
  temas.forEach((tema) => params.append("tema", tema));
  return params;
}

export function fetchQuestionProgress(
  discipline: string,
  subcategory: string,
  temas: string[] = [],
): Promise<QuestionProgress> {
  return api
    .get<ApiRecord>(`/questions/progress?${subcategoryQuery(discipline, subcategory, temas)}`)
    .then(parseQuestionProgress);
}

/** Assuntos of a subcategory with the student's progress in each, biggest first. */
export function fetchQuestionTemas(discipline: string, subcategory: string): Promise<QuestionTemaItem[]> {
  return api
    .get<ApiRecord>(`/questions/temas?${subcategoryQuery(discipline, subcategory, [])}`)
    .then(parseQuestionTemas);
}

/** One round of `size` unanswered (`new`) or latest-wrong (`review`) questions, in random order. */
export function fetchQuestionRound(
  discipline: string,
  subcategory: string,
  size: number,
  mode: "new" | "review",
  temas: string[] = [],
): Promise<QuestionRound> {
  const params = subcategoryQuery(discipline, subcategory, temas);
  params.set("size", String(size));
  params.set("mode", mode);
  return api
    .get<ApiRecord>(`/questions/round?${params}`)
    .then((res) => parseQuestionRound(res, { mode, size, discipline, subcategory }));
}

/**
 * Random round from the student's whole exam (every area and matéria),
 * unanswered questions first. Each question keeps its own matéria.
 */
export function fetchRandomRound(size: number, discipline: string, subcategory: string): Promise<QuestionRound> {
  return api
    .get<ApiRecord>(`/questions/random-round?${new URLSearchParams({ size: String(size) })}`)
    .then((res) => parseQuestionRound(res, { mode: "new", size, discipline, subcategory }));
}

/** `GET /reviews/today`: spaced reviews due today, oldest due first. Each question keeps its own matéria. */
export function fetchDueReviewsRound(size: number, discipline: string, subcategory: string): Promise<QuestionRound> {
  return api
    .get<ApiRecord>(`/reviews/today?${new URLSearchParams({ size: String(size) })}`)
    .then((res) => parseQuestionRound(res, { mode: "review", size, discipline, subcategory }));
}

/**
 * `GET /error-notebook/round`: "Praticar estas", notebook questions under the
 * list's filter (area and matéria pair; null = the whole notebook), random order.
 */
export function fetchNotebookRound(
  filter: { discipline: string; subcategory: string } | null,
  size: number,
  discipline: string,
  subcategory: string,
): Promise<QuestionRound> {
  const params = new URLSearchParams({ size: String(size) });
  if (filter?.discipline) params.set("discipline", filter.discipline);
  if (filter?.subcategory) params.set("subcategory", filter.subcategory);
  return api
    .get<ApiRecord>(`/error-notebook/round?${params}`)
    .then((res) => parseQuestionRound(res, { mode: "review", size, discipline, subcategory }));
}

/** OAB: most cited law articles of a matéria; empty while the list is unreviewed. */
export function fetchOabArticles(subcategory: string): Promise<OabArticle[]> {
  return api
    .get<ApiRecord>(`/questions/articles?${new URLSearchParams({ subcategory })}`)
    .then(parseOabArticles);
}

/**
 * One trail round (app's loadTrailQuestionRound): `size` unanswered questions
 * of a unit, or the block's 10-question checkpoint. The round is the whole session.
 */
export function fetchTrailRound(
  source: TrailSessionSource,
  size: number,
  discipline: string,
  subcategory: string,
): Promise<QuestionRound> {
  const slug = encodeURIComponent(source.slug);
  const path =
    source.kind === "checkpoint"
      ? `/trails/${slug}/checkpoints/${encodeURIComponent(source.checkpointId)}/round`
      : `/trails/${slug}/units/${encodeURIComponent(source.unitId)}/round?${new URLSearchParams({ size: String(size) })}`;
  return api.get<ApiRecord>(path).then((res) => parseQuestionRound(res, { mode: "new", size, discipline, subcategory }));
}

export function submitAttempt(payload: AttemptPayload): Promise<AttemptResult> {
  return api.post<AttemptResult>("/attempts", payload);
}

/** Flags a broken question for review (app's reportQuestion). */
export function reportQuestion(questionId: number, payload: QuestionReportPayload): Promise<QuestionReportResult> {
  return api.post<QuestionReportResult>(`/questions/${questionId}/report`, payload);
}
