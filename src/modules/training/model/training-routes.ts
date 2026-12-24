import type { TrailSessionSource, TrainingSessionMode } from "@/src/modules/training/model/training-types";

/** Round sizes offered on the subject page (app's TrainingSessionMode.roundSizes). */
export const ROUND_SIZES = [5, 10, 20] as const;
export const DEFAULT_ROUND_SIZE = 10;

/** `?modo=` values: Portuguese words in the URL, wire names in code. */
const MODE_PARAMS: Record<TrainingSessionMode, string> = {
  full: "simulado",
  round: "rodada",
  review: "revisao",
  checkpoint: "checkpoint",
};

/** Missing or unknown `?modo=` is the full simulado (old links). */
export function parseSessionModeParam(raw: string | undefined): TrainingSessionMode {
  const value = raw?.trim().toLowerCase();
  if (value === MODE_PARAMS.round) return "round";
  if (value === MODE_PARAMS.review) return "review";
  if (value === MODE_PARAMS.checkpoint) return "checkpoint";
  return "full";
}

/** `?trilha=&unidade=` or `?trilha=&checkpoint=`: a trail session; null otherwise. */
export function parseTrailSourceParams(params: {
  trilha?: string;
  unidade?: string;
  checkpoint?: string;
}): TrailSessionSource | null {
  const slug = params.trilha?.trim();
  if (!slug) return null;
  const checkpointId = params.checkpoint?.trim();
  if (checkpointId) return { kind: "checkpoint", slug, checkpointId };
  const unitId = params.unidade?.trim();
  return unitId ? { kind: "unit", slug, unitId } : null;
}

/**
 * A trail session (app's _openSession from TrailTab): the area name is the
 * discipline and the unit title (or "Checkpoint N, Área") the subcategory,
 * so `/sessions` and `/attempts` get the same values as from the app.
 */
export function trailSessionHref({
  discipline,
  subcategory,
  source,
}: {
  discipline: string;
  subcategory: string;
  source: TrailSessionSource;
}): string {
  const params = new URLSearchParams({ disciplina: discipline, subcategoria: subcategory, trilha: source.slug });
  if (source.kind === "checkpoint") {
    params.set("modo", MODE_PARAMS.checkpoint);
    params.set("checkpoint", source.checkpointId);
  } else {
    params.set("modo", MODE_PARAMS.round);
    params.set("unidade", source.unitId);
  }
  return `/treino/sessao?${params}`;
}

/** A saved session waiting to be continued, as the API describes its `/sessions` slot. */
export interface ResumableSession {
  discipline: string;
  subcategory: string;
  mode: TrainingSessionMode;
  roundSize: number | null;
  temas: string[];
  /** Set when the slot is a trail unit or checkpoint. */
  trail: TrailSessionSource | null;
}

/**
 * "Continuar" outside the subject page. The mode must be the saved one: a
 * session opened in another mode ignores the saved copy and overwrites it.
 * For the same reason the trail source only applies when its mode matches: a
 * matéria and a trail unit may share a name, and so the slot.
 */
export function resumeSessionHref({ discipline, subcategory, mode, roundSize, temas, trail }: ResumableSession): string {
  if (trail && mode === (trail.kind === "checkpoint" ? "checkpoint" : "round")) {
    return trailSessionHref({ discipline, subcategory, source: trail });
  }
  return trainingSessionHref({ discipline, subcategory, mode, roundSize: roundSize ?? DEFAULT_ROUND_SIZE, temas });
}

export function parseRoundSizeParam(raw: string | undefined): number {
  const value = Number(raw);
  return ROUND_SIZES.find((size) => size === value) ?? DEFAULT_ROUND_SIZE;
}

/** `?assunto=` may repeat; blanks and duplicates are dropped. */
export function parseTemasParam(raw: string | string[] | undefined): string[] {
  const values = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

/** The areas screen, opened on one area's subjects. */
export function trainingAreaHref(discipline: string): string {
  return `/treino?${new URLSearchParams({ area: discipline })}`;
}

/** Subject page (app's TrainingDetailScreen), optionally opened with some assuntos chosen. */
export function trainingDetailHref(discipline: string, subcategory: string, temas: string[] = []): string {
  const params = new URLSearchParams({ disciplina: discipline, subcategoria: subcategory });
  temas.forEach((tema) => params.append("assunto", tema));
  return `/treino/materia?${params}`;
}

/**
 * The random round's session labels (contract): saved like any subject's
 * session, while each answer keeps its question's own matéria.
 */
export const RANDOM_DISCIPLINE = "Aleatório";
export const RANDOM_SUBCATEGORY = "Prova inteira";

export function isRandomSession(discipline: string, subcategory: string): boolean {
  return discipline === RANDOM_DISCIPLINE && subcategory === RANDOM_SUBCATEGORY;
}

/**
 * Mentoria's due spaced reviews and the Caderno de erros' "Praticar estas":
 * like the random round, sessions of their own (same labels as the app, so
 * `/sessions` resumes across both) whose answers count for each question's
 * own matéria. Both are review-mode rounds.
 */
export const REVIEWS_DISCIPLINE = "Revisões";
export const REVIEWS_SUBCATEGORY = "Revisões de hoje";
export const NOTEBOOK_DISCIPLINE = "Caderno de erros";
/** Notebook session label without a matéria filter; filtered sessions are labeled with the matéria. */
export const NOTEBOOK_ALL_SUBCATEGORY = "Todas as matérias";
/** Size of the due-reviews round (the API's default and largest). */
export const REVIEWS_ROUND_SIZE = 20;

/** Sessions mixing matérias, drawn from somewhere other than one subject. */
export type MixedSessionKind = "random" | "reviews" | "notebook";

export function mixedSessionKind(discipline: string, subcategory: string): MixedSessionKind | null {
  if (isRandomSession(discipline, subcategory)) return "random";
  if (discipline === REVIEWS_DISCIPLINE && subcategory === REVIEWS_SUBCATEGORY) return "reviews";
  if (discipline === NOTEBOOK_DISCIPLINE && subcategory.trim()) return "notebook";
  return null;
}

/** "Revisar agora": the round of spaced reviews due today. */
export function dueReviewsSessionHref(): string {
  return trainingSessionHref({
    discipline: REVIEWS_DISCIPLINE,
    subcategory: REVIEWS_SUBCATEGORY,
    mode: "review",
    roundSize: REVIEWS_ROUND_SIZE,
    temas: [],
  });
}

/**
 * "Praticar estas": a round of the Caderno de erros under its filter. The
 * filter is a (discipline, matéria) pair (the same matéria may exist in two
 * areas); the label keeps only the matéria, the area rides in `?area=`.
 */
export function notebookSessionHref(filter: { discipline: string; subcategory: string } | null): string {
  const href = trainingSessionHref({
    discipline: NOTEBOOK_DISCIPLINE,
    subcategory: filter?.subcategory || NOTEBOOK_ALL_SUBCATEGORY,
    mode: "review",
    roundSize: DEFAULT_ROUND_SIZE,
    temas: [],
  });
  return filter?.discipline ? `${href}&${new URLSearchParams({ area: filter.discipline })}` : href;
}

/**
 * The notebook filter behind a session label: null for "Todas as matérias",
 * otherwise the matéria with its area (empty when the link had none).
 */
export function notebookSessionFilter(
  subcategory: string,
  area: string | null,
): { discipline: string; subcategory: string } | null {
  return subcategory === NOTEBOOK_ALL_SUBCATEGORY ? null : { discipline: area ?? "", subcategory };
}

/** A round drawn from the whole exam. */
export function randomSessionHref(roundSize: number): string {
  return trainingSessionHref({
    discipline: RANDOM_DISCIPLINE,
    subcategory: RANDOM_SUBCATEGORY,
    mode: "round",
    roundSize,
    temas: [],
  });
}

export function trainingSessionHref({
  discipline,
  subcategory,
  mode,
  roundSize,
  temas,
}: {
  discipline: string;
  subcategory: string;
  mode: TrainingSessionMode;
  roundSize: number;
  temas: string[];
}): string {
  const params = new URLSearchParams({ disciplina: discipline, subcategoria: subcategory });
  if (mode !== "full") {
    params.set("modo", MODE_PARAMS[mode]);
    params.set("tamanho", String(roundSize));
    temas.forEach((tema) => params.append("assunto", tema));
  }
  return `/treino/sessao?${params}`;
}
