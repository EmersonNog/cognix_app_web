import { api } from "@/src/lib/api-client";
import { normalizeQuestion, normalizeSubcategoryItem } from "@/src/modules/training/model/training-parsers";
import type {
  AttemptPayload,
  AttemptResult,
  QuestionsPage,
  SubcategoryItem,
} from "@/src/modules/training/model/training-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ApiRecord = Record<string, any>;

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

export function submitAttempt(payload: AttemptPayload): Promise<AttemptResult> {
  return api.post<AttemptResult>("/attempts", payload);
}
