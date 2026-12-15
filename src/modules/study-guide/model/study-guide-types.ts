/**
 * How the student chose to study inside Questões (`GET/PUT /users/study-mode`);
 * null until they pick one. App and site follow the same saved choice.
 */
export type StudyMode = "mais_cai" | "edital" | "aleatorio";

/** Button order in Questões. */
export const STUDY_MODES: readonly StudyMode[] = ["mais_cai", "edital", "aleatorio"];

export const STUDY_MODE_LABELS: Record<StudyMode, string> = {
  mais_cai: "O que mais cai",
  edital: "Tudo do edital",
  aleatorio: "Aleatório",
};

/** Years the incidence covers and how to say it ("nos últimos 10 ENEMs (2016–2025)"). */
export interface IncidencePeriod {
  from: number | null;
  to: number | null;
  label: string;
}

/** One assunto of `GET /questions/incidence`, with the student's progress in it. */
export interface IncidenceItem {
  discipline: string;
  subcategory: string;
  tema: string;
  /** % of the matéria's questions in the period; null when the matéria has too few questions. */
  pct: number | null;
  /** % of the whole exam in the period (one decimal); the list is sorted by it. */
  examShare: number;
  /** Questions of the assunto in the period. */
  questions: number;
  total: number;
  answered: number;
  wrong: number;
}

export interface Incidence {
  period: IncidencePeriod | null;
  items: IncidenceItem[];
}

/** One assunto of the exam's edital (`GET /study/edital`). */
export interface EditalTema {
  tema: string;
  total: number;
  answered: number;
  studied: boolean;
  /** Studied, or enough questions answered. */
  done: boolean;
  conteudos: string[];
  /** Contents listed in the edital that never appeared in our question bank. */
  naoCaiu: string[];
}

export interface EditalSubject {
  subcategory: string;
  temas: EditalTema[];
}

export interface EditalArea {
  discipline: string;
  subjects: EditalSubject[];
}

export interface EditalCoverage {
  done: number;
  total: number;
  pct: number;
}

export interface Edital {
  fonte: { titulo: string; url: string } | null;
  coverage: EditalCoverage;
  areas: EditalArea[];
}
