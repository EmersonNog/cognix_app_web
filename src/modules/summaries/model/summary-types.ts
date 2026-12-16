/** Web twin of `lib/services/summaries/models.dart` and `parsers.dart`. */
export interface SummaryNode {
  title: string;
  items: string[];
}

export interface SummaryStats {
  totalAttempts: number;
  totalCorrect: number;
  accuracyPercent: number;
  lastAttemptAt: Date | null;
}

export interface SummaryData {
  title: string;
  discipline: string;
  subcategory: string;
  nodes: SummaryNode[];
  stats: SummaryStats;
  lockedUntilComplete: boolean;
  lockedMessage: string | null;
}

export const MAX_SUMMARY_NODES = 4;
export const MAX_ITEMS_PER_SUMMARY_NODE = 3;

type ApiRecord = Record<string, unknown>;

function record(value: unknown): ApiRecord {
  return typeof value === "object" && value !== null ? (value as ApiRecord) : {};
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const raw = value.trim();
  const hasZone = raw.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(raw);
  const date = new Date(hasZone ? raw : `${raw}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toInt(value: unknown): number {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toNumber(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parseSummaryData(
  payload: unknown,
  fallbackDiscipline: string,
  fallbackSubcategory: string,
): SummaryData {
  const body = record(payload);
  const rawNodes = Array.isArray(body.nodes) ? body.nodes : [];
  const nodes: SummaryNode[] = [];
  for (const raw of rawNodes.slice(0, MAX_SUMMARY_NODES)) {
    const node = record(raw);
    const title = String(node.title ?? "").trim();
    const itemsRaw = Array.isArray(node.items) ? node.items : [];
    const items = itemsRaw
      .slice(0, MAX_ITEMS_PER_SUMMARY_NODE)
      .map((item) => String(item ?? "").trim())
      .filter(Boolean);
    if (title && items.length > 0) nodes.push({ title, items });
  }
  const statsRaw = record(body.stats);
  return {
    title: String(body.title ?? `${fallbackSubcategory} - Resumo`),
    discipline: String(body.discipline ?? fallbackDiscipline),
    subcategory: String(body.subcategory ?? fallbackSubcategory),
    nodes,
    stats: {
      totalAttempts: toInt(statsRaw.total_attempts),
      totalCorrect: toInt(statsRaw.total_correct),
      accuracyPercent: toNumber(statsRaw.accuracy_percent),
      lastAttemptAt: parseDate(statsRaw.last_attempt_at),
    },
    lockedUntilComplete: body.locked_until_complete === true,
    lockedMessage: body.locked_message == null ? null : String(body.locked_message),
  };
}

/** "dd/mm/aaaa hh:mm" in local time (formatShortDateTime in the app). */
export function formatShortDateTime(value: Date | null): string {
  if (!value) return "Sem tentativas";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(value.getDate())}/${pad(value.getMonth() + 1)}/${value.getFullYear()} ${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

/** Subject used as the mind-map root (`_rootTitle` in training_summary_map_panel.dart). */
export function summaryRootTitle(summary: SummaryData, subject: string): string {
  const title = subject.trim();
  if (title) return title;
  const sanitized = summary.title.replace(/ - Resumo$/i, "").trim();
  return sanitized || "Resumo";
}
