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
