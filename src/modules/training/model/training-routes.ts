import type { TrainingSessionMode } from "@/src/modules/training/model/training-types";

/** Round sizes offered on the subject page (app's TrainingSessionMode.roundSizes). */
export const ROUND_SIZES = [5, 10, 20] as const;
export const DEFAULT_ROUND_SIZE = 10;

/** `?modo=` values: Portuguese words in the URL, wire names in code. */
const MODE_PARAMS: Record<TrainingSessionMode, string> = {
  full: "simulado",
  round: "rodada",
  review: "revisao",
};

/** Missing or unknown `?modo=` is the full simulado (old links). */
export function parseSessionModeParam(raw: string | undefined): TrainingSessionMode {
  const value = raw?.trim().toLowerCase();
  if (value === MODE_PARAMS.round) return "round";
  if (value === MODE_PARAMS.review) return "review";
  return "full";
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

/** Subject page (app's TrainingDetailScreen). */
export function trainingDetailHref(discipline: string, subcategory: string): string {
  return `/treino/materia?${new URLSearchParams({ disciplina: discipline, subcategoria: subcategory })}`;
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
