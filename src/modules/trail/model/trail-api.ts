import { api } from "@/src/lib/api-client";
import { isJsonObject } from "@/src/lib/json";
import type {
  TrailCheckpointResult,
  TrailDetail,
  TrailItem,
  TrailItemState,
  TrailLanguage,
  TrailSummary,
} from "@/src/modules/trail/model/trail-types";

type ApiRecord = Record<string, unknown>;

function int(value: unknown): number {
  const parsed = Math.trunc(Number(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : value == null ? "" : String(value).trim();
}

const ITEM_STATES: readonly TrailItemState[] = ["done", "current", "available", "locked", "passed"];

/** Unknown states are locked, as in the app's TrailItemState.fromWire. */
function parseState(value: unknown): TrailItemState {
  return ITEM_STATES.find((state) => state === value) ?? "locked";
}

function parseLanguage(value: unknown): TrailLanguage | null {
  return value === "ingles" || value === "espanhol" ? value : null;
}

function parseItem(row: ApiRecord): TrailItem {
  const base = { id: text(row.id), title: text(row.title), state: parseState(row.state) };
  if (row.type === "checkpoint") {
    return { type: "checkpoint", ...base, bestCorrect: row.best_correct == null ? null : int(row.best_correct) };
  }
  return {
    type: "unit",
    ...base,
    index: int(row.index),
    answered: int(row.answered),
    total: int(row.total),
    rounds: int(row.rounds),
    isLanguageUnit: row.language_unit === true,
  };
}

function parseDetail(row: ApiRecord): TrailDetail {
  return {
    slug: text(row.slug),
    title: text(row.title),
    shortTitle: text(row.short_title) || text(row.title),
    language: parseLanguage(row.language),
    items: Array.isArray(row.items) ? row.items.filter(isJsonObject).map(parseItem) : [],
  };
}

export function fetchTrail(slug: string): Promise<TrailDetail> {
  return api.get<ApiRecord>(`/trails/${encodeURIComponent(slug)}`).then(parseDetail);
}

export function fetchTrails(): Promise<TrailSummary[]> {
  return api.get<ApiRecord>("/trails").then((res) =>
    (Array.isArray(res.areas) ? res.areas : []).filter(isJsonObject).map((row) => ({
      slug: text(row.slug),
      title: text(row.title),
      shortTitle: text(row.short_title) || text(row.title),
      unitsTotal: int(row.units_total),
      unitsDone: int(row.units_done),
      currentUnitTitle: text(row.current_unit_title) || null,
    })),
  );
}

export function saveTrailLanguage(language: TrailLanguage): Promise<TrailLanguage | null> {
  return api.put<ApiRecord>("/trails/preferences", { language }).then((res) => parseLanguage(res.language));
}

export function postTrailCheckpointResult(
  slug: string,
  checkpointId: string,
  correct: number,
  total: number,
): Promise<TrailCheckpointResult> {
  return api
    .post<ApiRecord>(
      `/trails/${encodeURIComponent(slug)}/checkpoints/${encodeURIComponent(checkpointId)}/result`,
      { correct, total },
    )
    .then((res) => ({ passed: res.passed === true, bestCorrect: int(res.best_correct) }));
}
