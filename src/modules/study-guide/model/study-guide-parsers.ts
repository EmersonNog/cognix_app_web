import { isApiRecord, nonNegativeInt } from "@/src/modules/training/model/training-parsers";
import {
  STUDY_MODES,
  type Edital,
  type EditalArea,
  type EditalCoverage,
  type EditalSubject,
  type EditalTema,
  type Incidence,
  type IncidenceItem,
  type StudyMode,
} from "@/src/modules/study-guide/model/study-guide-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ApiRecord = Record<string, any>;

export function parseStudyMode(raw: unknown): StudyMode | null {
  const value = String(raw ?? "").trim().toLowerCase();
  return STUDY_MODES.find((mode) => mode === value) ?? null;
}

export function parseIncidence(payload: ApiRecord): Incidence {
  const period = isApiRecord(payload.period)
    ? {
        from: nonNegativeInt(payload.period.from) ?? null,
        to: nonNegativeInt(payload.period.to) ?? null,
        label: text(payload.period.label),
      }
    : null;
  const items: IncidenceItem[] = Array.isArray(payload.items)
    ? payload.items
        .filter(isApiRecord)
        .map((row: ApiRecord) => ({
          discipline: text(row.discipline),
          subcategory: text(row.subcategory),
          tema: text(row.tema),
          pct: nonNegativeInt(row.pct) ?? null,
          examShare: Number.isFinite(Number(row.exam_share)) ? Math.max(0, Number(row.exam_share)) : 0,
          questions: nonNegativeInt(row.questions) ?? 0,
          total: nonNegativeInt(row.total) ?? 0,
          answered: nonNegativeInt(row.answered) ?? 0,
          wrong: nonNegativeInt(row.wrong) ?? 0,
        }))
        .filter((item: IncidenceItem) => item.discipline && item.subcategory && item.tema)
    : [];
  return { period, items };
}

export function parseEdital(payload: ApiRecord): Edital {
  const fonte = isApiRecord(payload.fonte) && text(payload.fonte.titulo)
    ? { titulo: text(payload.fonte.titulo), url: text(payload.fonte.url) }
    : null;
  return {
    fonte,
    coverage: parseCoverage(payload.coverage),
    areas: records(payload.areas)
      .map((area): EditalArea => ({
        discipline: text(area.discipline),
        subjects: records(area.subjects)
          .map((subject): EditalSubject => ({
            subcategory: text(subject.subcategory),
            temas: records(subject.temas).map(parseEditalTema).filter((tema) => tema.tema.length > 0),
          }))
          .filter((subject) => subject.subcategory.length > 0 && subject.temas.length > 0),
      }))
      .filter((area) => area.discipline.length > 0 && area.subjects.length > 0),
  };
}

function parseEditalTema(row: ApiRecord): EditalTema {
  return {
    tema: text(row.tema),
    total: nonNegativeInt(row.total) ?? 0,
    answered: nonNegativeInt(row.answered) ?? 0,
    studied: row.studied === true,
    done: row.done === true,
    conteudos: texts(row.conteudos),
    naoCaiu: texts(row.nao_caiu),
  };
}

function parseCoverage(raw: unknown): EditalCoverage {
  if (!isApiRecord(raw)) return { done: 0, total: 0, pct: 0 };
  return {
    done: nonNegativeInt(raw.done) ?? 0,
    total: nonNegativeInt(raw.total) ?? 0,
    pct: nonNegativeInt(raw.pct) ?? 0,
  };
}

function records(raw: unknown): ApiRecord[] {
  return Array.isArray(raw) ? raw.filter(isApiRecord) : [];
}

function text(raw: unknown): string {
  return raw === null || raw === undefined ? "" : String(raw).trim();
}

function texts(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.map(text).filter(Boolean) : [];
}
