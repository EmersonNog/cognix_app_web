import { api, ApiError } from "@/src/lib/api-client";
import { parseEdital, parseIncidence, parseStudyMode } from "@/src/modules/study-guide/model/study-guide-parsers";
import type { Edital, EditalTema, Incidence, StudyMode } from "@/src/modules/study-guide/model/study-guide-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ApiRecord = Record<string, any>;

/** The saved study mode; null while the student has not chosen one. */
export function fetchStudyMode(): Promise<StudyMode | null> {
  return api.get<ApiRecord>("/users/study-mode").then((res) => parseStudyMode(res.mode));
}

/** Saves the study mode; resolves to the value the server kept. */
export function saveStudyMode(mode: StudyMode): Promise<StudyMode | null> {
  return api.put<ApiRecord>("/users/study-mode", { mode }).then((res) => parseStudyMode(res.mode));
}

/** "O que mais cai": every assunto of the exam, most frequent first. */
export function fetchIncidence(): Promise<Incidence> {
  return api.get<ApiRecord>("/questions/incidence").then(parseIncidence);
}

/** The exam's edital with the student's coverage; null when there is none for their exam yet. */
export async function fetchEdital(): Promise<Edital | null> {
  try {
    return parseEdital(await api.get<ApiRecord>("/study/edital"));
  } catch (err: unknown) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

/** "Já estudei" on an edital assunto; resolves to the saved value. */
export function saveTemaStudied(
  discipline: string,
  subcategory: string,
  tema: string,
  studied: boolean,
): Promise<boolean> {
  return api
    .put<ApiRecord>("/study/edital/studied", { discipline, subcategory, tema, studied })
    .then((res) => res.studied === true);
}

/** The API's rule: studied, or at least min(5, total) questions answered (assuntos without questions only by "Já estudei"). */
export function isEditalTemaDone(tema: Pick<EditalTema, "studied" | "answered" | "total">): boolean {
  return tema.studied || (tema.total > 0 && tema.answered >= Math.min(5, tema.total));
}
