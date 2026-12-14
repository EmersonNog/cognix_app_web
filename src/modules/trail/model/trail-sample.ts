import type { TrailDetail, TrailItemState, TrailUnit } from "@/src/modules/trail/model/trail-types";

const SAMPLE_TITLES: Record<string, { shortTitle: string; titles: string[] }> = {
  humanas: { shortTitle: "Ciências Humanas", titles: ["Brasil Colônia", "Era Vargas", "Geopolítica", "Filosofia antiga"] },
  linguagens: {
    shortTitle: "Linguagens",
    titles: ["Interpretação de texto", "Gêneros textuais", "Figuras de linguagem", "Literatura brasileira"],
  },
  oab: {
    shortTitle: "OAB",
    titles: [
      "Inscrição e exercício da advocacia",
      "Princípios fundamentais e remédios constitucionais",
      "Parte geral do Código Civil, parte 1",
      "Princípios e organização administrativa",
    ],
  },
  revalida: {
    shortTitle: "Revalida",
    titles: ["Hipertensão arterial sistêmica", "Abdome agudo", "Pré-natal de baixo risco", "Puericultura e vacinação"],
  },
  residencia: {
    shortTitle: "Residência",
    titles: ["Insuficiência cardíaca", "Trauma e ATLS", "Bronquiolite e asma na infância", "Vigilância epidemiológica"],
  },
  matematica: { shortTitle: "Matemática", titles: ["Razão e proporção", "Porcentagem", "Funções", "Geometria plana"] },
};

const DEFAULT_SAMPLE = {
  shortTitle: "Ciências da Natureza",
  titles: ["Ecologia", "Citologia", "Cinemática", "Estequiometria"],
};

/**
 * Shape-only trail for the locked preview (app's _sampleTrail): two finished
 * units and a passed checkpoint, the current unit halfway, the rest locked.
 */
export function sampleTrail(slug: string): TrailDetail {
  const { shortTitle, titles } = SAMPLE_TITLES[slug] ?? DEFAULT_SAMPLE;
  const unit = (index: number, state: TrailItemState, answered: number, rounds: number): TrailUnit => ({
    type: "unit",
    id: `sample-${index}`,
    title: titles[index - 1],
    state,
    index,
    answered,
    total: rounds * 10,
    rounds,
    isLanguageUnit: false,
  });
  return {
    slug,
    title: shortTitle,
    shortTitle,
    language: null,
    items: [
      unit(1, "done", 20, 2),
      unit(2, "done", 20, 2),
      { type: "checkpoint", id: "sample-checkpoint-1", title: "Checkpoint 1", state: "passed", bestCorrect: 8 },
      unit(3, "current", 10, 3),
      unit(4, "locked", 0, 2),
      { type: "checkpoint", id: "sample-checkpoint-2", title: "Checkpoint 2", state: "locked", bestCorrect: null },
    ],
  };
}
