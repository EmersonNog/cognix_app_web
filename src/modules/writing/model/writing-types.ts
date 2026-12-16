/**
 * Web twin of the app's writing models/parsers
 * (`lib/services/writing/models/*` and `parsers/*`).
 */
export interface WritingTheme {
  id: string;
  title: string;
  category: string;
  description: string;
  keywords: string[];
  difficulty: string;
  exam: string;
}

export interface WritingThemesData {
  items: WritingTheme[];
  categories: string[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
  monthlyTheme: WritingTheme | null;
}

export interface WritingDraft {
  theme: WritingTheme;
  thesis: string;
  repertoire: string;
  argumentOne: string;
  argumentTwo: string;
  intervention: string;
  finalText: string;
  submissionId: number | null;
}

export interface WritingChecklistItem {
  label: string;
  completed: boolean;
  helper: string;
}

export interface WritingCompetencyFeedback {
  title: string;
  score: number;
  comment: string;
}

export interface WritingRewriteSuggestion {
  section: string;
  issue: string;
  suggestion: string;
  example: string;
}

export interface WritingFeedback {
  estimatedScore: number;
  summary: string;
  competencies: WritingCompetencyFeedback[];
  rewriteSuggestions: WritingRewriteSuggestion[];
  checklist: WritingChecklistItem[];
  submissionId: number | null;
  versionId: number | null;
  versionNumber: number | null;
}

export interface WritingSubmissionSummary {
  id: number;
  theme: WritingTheme;
  status: string;
  currentVersion: number;
  latestScore: number | null;
  latestSummary: string;
  lastAnalyzedAt: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface WritingSubmissionVersion {
  id: number;
  versionNumber: number;
  thesis: string;
  repertoire: string;
  argumentOne: string;
  argumentTwo: string;
  intervention: string;
  finalText: string;
  estimatedScore: number;
  summary: string;
  checklist: WritingChecklistItem[];
  competencies: WritingCompetencyFeedback[];
  rewriteSuggestions: WritingRewriteSuggestion[];
  analyzedAt: Date | null;
  createdAt: Date | null;
}

export interface WritingSubmissionDetail extends WritingSubmissionSummary {
  versions: WritingSubmissionVersion[];
  versionsTotal: number;
  versionsLimit: number;
  versionsOffset: number;
  versionsHasMore: boolean;
}

export interface WritingSubmissionsData {
  items: WritingSubmissionSummary[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface WritingImageScanResult {
  text: string;
  confidence: number;
  warnings: string[];
}

export function writingImageNeedsReview(result: WritingImageScanResult): boolean {
  return result.confidence < 0.78 || result.warnings.length > 0;
}

type ApiRecord = Record<string, unknown>;

function record(value: unknown): ApiRecord {
  return typeof value === "object" && value !== null ? (value as ApiRecord) : {};
}

function list(value: unknown): ApiRecord[] {
  return Array.isArray(value) ? value.map(record) : [];
}

function int(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number.parseInt(String(value ?? "0"), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nullableInt(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = int(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function trimmed(value: unknown): string {
  return text(value).trim();
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item)).filter((item) => item.trim().length > 0);
}

function parseDate(value: unknown): Date | null {
  const raw = trimmed(value);
  if (!raw) return null;
  const normalized = raw.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(raw) ? raw : `${raw}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseWritingTheme(payload: unknown): WritingTheme {
  const body = record(payload);
  return {
    id: text(body.id),
    title: text(body.title),
    category: text(body.category),
    description: text(body.description),
    keywords: stringList(body.keywords),
    difficulty: text(body.difficulty, "médio"),
    exam: text(body.exam, "ENEM"),
  };
}

export function parseWritingThemesData(payload: unknown): WritingThemesData {
  const body = record(payload);
  return {
    items: list(body.items).map(parseWritingTheme),
    categories: stringList(body.categories),
    total: int(body.total),
    limit: int(body.limit),
    offset: int(body.offset),
    hasMore: body.has_more === true,
    monthlyTheme: body.monthly_theme ? parseWritingTheme(body.monthly_theme) : null,
  };
}

export function parseWritingChecklistItem(payload: unknown): WritingChecklistItem {
  const body = record(payload);
  return {
    label: text(body.label),
    completed: body.completed === true,
    helper: text(body.helper),
  };
}

export function parseWritingCompetency(payload: unknown): WritingCompetencyFeedback {
  const body = record(payload);
  return {
    title: text(body.title),
    score: Math.max(0, Math.min(200, int(body.score))),
    comment: text(body.comment),
  };
}

function parseChecklist(value: unknown): WritingChecklistItem[] {
  return list(value).map(parseWritingChecklistItem);
}

function parseCompetencies(value: unknown): WritingCompetencyFeedback[] {
  return list(value).map(parseWritingCompetency);
}

function parseRewriteSuggestions(value: unknown): WritingRewriteSuggestion[] {
  return list(value).map((body) => ({
    section: text(body.section),
    issue: text(body.issue),
    suggestion: text(body.suggestion),
    example: text(body.example),
  }));
}

const WRITING_CHECK_LABELS = [
  "Aderência ao tema",
  "Tese clara",
  "Repertório sociocultural",
  "Dois argumentos",
  "Proposta completa",
  "Texto em formato dissertativo",
] as const;

/** Pending checklist shown before the student clicks "Montar o texto com o roteiro". */
export function pendingWritingChecklist(): WritingChecklistItem[] {
  return WRITING_CHECK_LABELS.map((label) => ({
    label,
    completed: false,
    helper: "Clique em Montar o texto com o roteiro para avaliar.",
  }));
}

/** `POST /writing/check` response: 6 items in the app's order, missing labels stay pending. */
export function parseWritingChecklist(payload: unknown): WritingChecklistItem[] {
  const body = record(payload);
  const byLabel = new Map<string, WritingChecklistItem>();
  for (const raw of list(body.items)) {
    const item = parseWritingChecklistItem(raw);
    if (item.label && !byLabel.has(item.label)) byLabel.set(item.label, item);
  }
  return WRITING_CHECK_LABELS.map(
    (label) =>
      byLabel.get(label) ?? {
        label,
        completed: false,
        helper: "Não foi possível avaliar este item.",
      },
  );
}

export function parseWritingFeedback(payload: unknown): WritingFeedback {
  const body = record(payload);
  return {
    estimatedScore: Math.max(0, Math.min(1000, int(body.estimated_score))),
    summary: text(body.summary),
    submissionId: nullableInt(body.submission_id),
    versionId: nullableInt(body.version_id),
    versionNumber: nullableInt(body.version_number),
    checklist: parseChecklist(body.checklist),
    competencies: parseCompetencies(body.competencies),
    rewriteSuggestions: parseRewriteSuggestions(body.rewrite_suggestions),
  };
}

export function parseWritingSubmissionSummary(payload: unknown): WritingSubmissionSummary {
  const body = record(payload);
  return {
    id: int(body.id),
    theme: parseWritingTheme(body.theme),
    status: text(body.status, "active"),
    currentVersion: int(body.current_version),
    latestScore: nullableInt(body.latest_score),
    latestSummary: text(body.latest_summary),
    lastAnalyzedAt: parseDate(body.last_analyzed_at),
    createdAt: parseDate(body.created_at),
    updatedAt: parseDate(body.updated_at),
  };
}

export function parseWritingSubmissionVersion(payload: unknown): WritingSubmissionVersion {
  const body = record(payload);
  return {
    id: int(body.id),
    versionNumber: int(body.version_number),
    thesis: text(body.thesis),
    repertoire: text(body.repertoire),
    argumentOne: text(body.argument_one),
    argumentTwo: text(body.argument_two),
    intervention: text(body.intervention),
    finalText: text(body.final_text),
    estimatedScore: Math.max(0, Math.min(1000, int(body.estimated_score))),
    summary: text(body.summary),
    checklist: parseChecklist(body.checklist),
    competencies: parseCompetencies(body.competencies),
    rewriteSuggestions: parseRewriteSuggestions(body.rewrite_suggestions),
    analyzedAt: parseDate(body.analyzed_at),
    createdAt: parseDate(body.created_at),
  };
}

export function parseWritingSubmissionsData(payload: unknown): WritingSubmissionsData {
  const body = record(payload);
  return {
    items: list(body.items).map(parseWritingSubmissionSummary),
    total: int(body.total),
    limit: int(body.limit),
    offset: int(body.offset),
    hasMore: body.has_more === true,
  };
}

export function parseWritingSubmissionDetail(payload: unknown): WritingSubmissionDetail {
  const summary = parseWritingSubmissionSummary(payload);
  const body = record(payload);
  const versions = list(body.versions).map(parseWritingSubmissionVersion);
  const versionsTotal = Object.prototype.hasOwnProperty.call(body, "versions_total")
    ? int(body.versions_total)
    : versions.length;
  return {
    ...summary,
    versions,
    versionsTotal,
    versionsLimit: int(body.versions_limit),
    versionsOffset: int(body.versions_offset),
    versionsHasMore: body.versions_has_more === true || versions.length < versionsTotal,
  };
}

export function parseWritingImageScanResult(payload: unknown): WritingImageScanResult {
  const body = record(payload);
  const confidence = typeof body.confidence === "number" ? body.confidence : Number(body.confidence);
  return {
    text: trimmed(body.text),
    confidence: Number.isFinite(confidence) ? Math.max(0, Math.min(1, confidence)) : 0,
    warnings: stringList(body.warnings).map((item) => item.trim()).filter(Boolean),
  };
}

/** "Cidadania · Fácil" (`writingThemeMeta` in the app). */
export function writingThemeMeta(theme: WritingTheme): string {
  const raw = theme.difficulty.trim().toLowerCase();
  const difficulty =
    raw === "facil" || raw === "fácil"
      ? "Fácil"
      : raw === "medio" || raw === "médio" || raw === ""
        ? "Médio"
        : raw === "dificil" || raw === "difícil"
          ? "Difícil"
          : theme.difficulty.trim();
  const category = theme.category.trim();
  return category ? `${category} · ${difficulty}` : difficulty;
}

/** "dd/mm/aaaa hh:mm" in local time (`formatShortDateTime` in the app). */
export function formatShortDateTime(value: Date | null): string {
  if (!value) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(value.getDate())}/${pad(value.getMonth() + 1)}/${value.getFullYear()} ${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

export function writingWordCount(finalText: string): number {
  return finalText
    .trim()
    .split(/\s+/)
    .filter((word) => word.trim().length > 0).length;
}

export function writingParagraphCount(finalText: string): number {
  return finalText
    .split(/\n\s*\n/)
    .filter((paragraph) => paragraph.trim().length > 0).length;
}

export function cleanWritingParagraph(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function composeWritingFinalText(draft: Pick<WritingDraft, "thesis" | "repertoire" | "argumentOne" | "argumentTwo" | "intervention">): string {
  return [
    cleanWritingParagraph(draft.thesis),
    cleanWritingParagraph(draft.repertoire),
    cleanWritingParagraph(draft.argumentOne),
    cleanWritingParagraph(draft.argumentTwo),
    cleanWritingParagraph(draft.intervention),
  ]
    .filter((item) => item.length > 0)
    .join("\n\n");
}

export function missingWritingSections(draft: Pick<WritingDraft, "thesis" | "repertoire" | "argumentOne" | "argumentTwo" | "intervention">): string[] {
  const missing: string[] = [];
  if (draft.thesis.trim().length === 0) missing.push("Tese");
  if (draft.repertoire.trim().length === 0) missing.push("Repertório");
  if (draft.argumentOne.trim().length === 0) missing.push("Argumento 1");
  if (draft.argumentTwo.trim().length === 0) missing.push("Argumento 2");
  if (draft.intervention.trim().length === 0) missing.push("Proposta de intervenção");
  return missing;
}

function normalizeMatchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function containsTerm(value: string, term: string): boolean {
  const normalizedTerm = normalizeMatchText(term);
  if (/^[a-z]+$/.test(normalizedTerm)) {
    return new RegExp(`\\b${normalizedTerm}\\b`).test(value);
  }
  return value.includes(normalizedTerm);
}

function hasAny(value: string, terms: string[]): boolean {
  return terms.some((term) => containsTerm(value, term));
}

/** Local checklist, same rules as `WritingService.buildChecklist` in the app. */
export function buildWritingChecklist(draft: WritingDraft): WritingChecklistItem[] {
  const normalizedText = normalizeMatchText(draft.finalText);
  const intervention = normalizeMatchText(draft.intervention);
  const wordCount = writingWordCount(draft.finalText);
  const paragraphCount = writingParagraphCount(draft.finalText);
  return [
    {
      label: "Tese clara",
      completed: draft.thesis.trim().length >= 28,
      helper: "Apresente uma posição objetiva sobre o problema.",
    },
    {
      label: "Repertório sociocultural",
      completed: draft.repertoire.trim().length >= 36,
      helper: "Use autor, lei, dado, obra ou acontecimento relevante.",
    },
    {
      label: "Dois argumentos",
      completed: draft.argumentOne.trim().length >= 32 && draft.argumentTwo.trim().length >= 32,
      helper: "Desenvolva duas causas ou consequências diferentes.",
    },
    {
      label: "Proposta completa",
      completed:
        hasAny(intervention, [
          "governo",
          "estado",
          "ministerio",
          "poder publico",
          "prefeitura",
          "escola",
          "escolas",
          "universidade",
          "instituicoes",
          "midia",
          "familia",
          "sociedade civil",
          "secretaria",
        ]) &&
        hasAny(intervention, [
          "campanha",
          "programa",
          "politica",
          "politicas",
          "projeto",
          "projetos",
          "acao",
          "acoes",
          "medida",
          "medidas",
          "iniciativa",
          "iniciativas",
          "palestra",
          "palestras",
          "debate",
          "debates",
          "promover",
          "criar",
          "implementar",
          "incentivar",
          "garantir",
          "ampliar",
          "desenvolver",
          "fiscalizar",
        ]) &&
        hasAny(intervention, [
          "por meio",
          "atraves",
          "mediante",
          "com o apoio",
          "em parceria",
          "por intermedio",
          "utilizando",
          "usando",
          "com base",
        ]) &&
        hasAny(intervention, [
          "para",
          "a fim de",
          "com o objetivo",
          "com a finalidade",
          "visando",
          "de modo a",
          "de forma a",
          "objetivando",
          "permitindo",
          "possibilitando",
          "fortalecendo",
          "contribuindo",
          "garantindo",
          "assegurando",
        ]),
      helper: "Inclua agente, ação, meio, finalidade e detalhamento.",
    },
    {
      label: "Texto em formato dissertativo",
      completed:
        wordCount >= 180 &&
        paragraphCount >= 4 &&
        hasAny(normalizedText, ["portanto", "assim", "dessa forma"]),
      helper: "Organize introdução, desenvolvimento e conclusão.",
    },
  ];
}

export function normalizeDraftField(value: string): string {
  return value
    .trim()
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n");
}

export function hasMeaningfulWritingChanges(draft: WritingDraft, initial: WritingDraft | null): boolean {
  if (!initial) return true;
  return (
    normalizeDraftField(draft.thesis) !== normalizeDraftField(initial.thesis) ||
    normalizeDraftField(draft.repertoire) !== normalizeDraftField(initial.repertoire) ||
    normalizeDraftField(draft.argumentOne) !== normalizeDraftField(initial.argumentOne) ||
    normalizeDraftField(draft.argumentTwo) !== normalizeDraftField(initial.argumentTwo) ||
    normalizeDraftField(draft.intervention) !== normalizeDraftField(initial.intervention) ||
    normalizeDraftField(draft.finalText) !== normalizeDraftField(initial.finalText)
  );
}

export function formatMissingSections(sections: string[]): string {
  if (sections.length === 0) return "";
  if (sections.length === 1) return sections[0];
  return `${sections.slice(0, -1).join(", ")} e ${sections[sections.length - 1]}`;
}

export function versionToDraft(theme: WritingTheme, submissionId: number, version: WritingSubmissionVersion): WritingDraft {
  return {
    theme,
    thesis: version.thesis,
    repertoire: version.repertoire,
    argumentOne: version.argumentOne,
    argumentTwo: version.argumentTwo,
    intervention: version.intervention,
    finalText: version.finalText,
    submissionId,
  };
}

export function versionToFeedback(submissionId: number, version: WritingSubmissionVersion): WritingFeedback {
  return {
    estimatedScore: version.estimatedScore,
    summary: version.summary,
    competencies: version.competencies,
    rewriteSuggestions: version.rewriteSuggestions,
    checklist: version.checklist,
    submissionId,
    versionId: version.id,
    versionNumber: version.versionNumber,
  };
}
