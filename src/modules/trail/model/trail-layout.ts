import type { TrailCheckpoint, TrailDetail, TrailUnit } from "@/src/modules/trail/model/trail-types";

export type TrailNodeKind = "round" | "lastRound" | "checkpoint";
export type TrailNodeState = "done" | "current" | "open" | "locked";

/** Flat study-object drawings on the trail margins (trail_stickers.dart). */
export type TrailSticker =
  | "leaf"
  | "flask"
  | "atom"
  | "globe"
  | "scroll"
  | "book"
  | "pencil"
  | "setSquare"
  | "compass";

/** One unit-round or checkpoint oval. */
export interface TrailNode {
  kind: TrailNodeKind;
  state: TrailNodeState;
  item: TrailUnit | TrailCheckpoint;
  /** 0-based round inside the unit (0 for checkpoints). */
  roundIndex: number;
}

export type TrailLayoutItem =
  | { type: "divider"; unit: TrailUnit; y: number }
  | { type: "node"; node: TrailNode; x: number; y: number }
  | { type: "sticker"; sticker: TrailSticker; x: number; y: number };

export interface TrailLayout {
  items: TrailLayoutItem[];
  /** Canvas size the positions were computed for. */
  width: number;
  height: number;
  /** Vertical center of the current node; null when the trail is finished. */
  currentNodeY: number | null;
}

// Same numbers as the app's TrailLayout.
const TOP = 28;
const DIVIDER_HEIGHT = 76;
const NODE_STEP = 104;
const BUBBLE_SPACE = 96;
const AMPLITUDE = 72;
const STICKER_EVERY = 5;
const STICKER_OFFSET = 118;

export const ROUND_SIZE = 10;

export function unitIsOpen(unit: TrailUnit): boolean {
  return unit.state === "current" || unit.state === "available";
}

/** Rounds of 10 questions fully answered (the last one may be shorter). */
export function roundsDone(unit: TrailUnit): number {
  if (unit.state === "done") return unit.rounds;
  return Math.min(Math.max(Math.floor(unit.answered / ROUND_SIZE), 0), unit.rounds);
}

function roundState(unit: TrailUnit, round: number): TrailNodeState {
  const done = roundsDone(unit);
  if (unit.state === "done" || round < done) return "done";
  if (!unitIsOpen(unit) || round > done) return "locked";
  return unit.state === "current" ? "current" : "open";
}

/** One row of the trail before positioning: a unit divider or a node. */
type TrailEntry = { type: "divider"; unit: TrailUnit } | { type: "node"; node: TrailNode };

/** Unit rounds become one node each; checkpoints close their block with a bigger trophy node. */
function buildEntries(trail: TrailDetail): TrailEntry[] {
  return trail.items.flatMap((item): TrailEntry[] => {
    if (item.type === "unit") {
      const rounds = Math.max(item.rounds, 1);
      const nodes = Array.from({ length: rounds }, (_, r): TrailEntry => ({
        type: "node",
        node: { kind: r === rounds - 1 ? "lastRound" : "round", state: roundState(item, r), item, roundIndex: r },
      }));
      return [{ type: "divider", unit: item }, ...nodes];
    }
    const state: TrailNodeState = item.state === "passed" ? "done" : item.state === "available" ? "open" : "locked";
    return [{ type: "node", node: { kind: "checkpoint", state, item, roundIndex: 0 } }];
  });
}

/** Absolute positions for every entry, for a canvas `width` wide (app's TrailLayout.compute). */
export function computeTrailLayout(trail: TrailDetail, width: number): TrailLayout {
  const stickers = trailStickersFor(trail.slug);
  const desktop = width >= 720;
  const amplitude = desktop ? 140 : AMPLITUDE;
  const stickerOffset = desktop ? 180 : STICKER_OFFSET;
  const nodeStep = desktop ? 112 : NODE_STEP;
  const centerX = width / 2;
  const items: TrailLayoutItem[] = [];
  let y = TOP;
  let nodeIndex = 0;
  let stickerIndex = 0;
  let currentNodeY: number | null = null;

  for (const entry of buildEntries(trail)) {
    if (entry.type === "divider") {
      items.push({ type: "divider", unit: entry.unit, y: y + 30 });
      y += DIVIDER_HEIGHT;
      continue;
    }
    if (entry.node.state === "current") y += BUBBLE_SPACE;
    const dx = Math.sin(nodeIndex * 0.95) * amplitude;
    const center = { x: centerX + dx, y: y + 36 };
    items.push({ type: "node", node: entry.node, ...center });
    if (entry.node.state === "current") currentNodeY = center.y;
    if (stickers.length > 0 && nodeIndex % STICKER_EVERY === 2) {
      // Sticker on the opposite side of the path's swing.
      const side = dx <= 0 ? 1 : -1;
      items.push({
        type: "sticker",
        sticker: stickers[stickerIndex % stickers.length],
        x: centerX + side * stickerOffset,
        y: center.y + 8,
      });
      stickerIndex++;
    }
    nodeIndex++;
    y += nodeStep;
  }
  return { items, width, height: y + 120, currentNodeY };
}

export function trailStickersFor(slug: string): TrailSticker[] {
  switch (slug) {
    case "natureza":
      return ["leaf", "flask", "atom"];
    case "humanas":
      return ["globe", "scroll"];
    case "linguagens":
      return ["book", "pencil"];
    case "matematica":
      return ["setSquare", "compass"];
    case "oab":
      return ["book", "scroll"];
    default:
      return ["book"];
  }
}

export function currentUnit(trail: TrailDetail): TrailUnit | null {
  return trail.items.find((item): item is TrailUnit => item.type === "unit" && item.state === "current") ?? null;
}

/** 1-based block number of a unit (blocks are split by checkpoints). */
export function blockOf(trail: TrailDetail, unit: TrailUnit): number {
  let block = 1;
  for (const item of trail.items) {
    if (item.id === unit.id) return block;
    if (item.type === "checkpoint") block += 1;
  }
  return block;
}

/** Top-bar area label (app's _areaLabel). */
export function areaLabel(slug: string): string {
  switch (slug) {
    case "oab":
      return "OAB";
    case "revalida":
      return "Revalida";
    case "residencia":
      return "Residência";
    case "natureza":
      return "Natureza";
    case "humanas":
      return "Humanas";
    case "linguagens":
      return "Linguagens";
    case "matematica":
      return "Matemática";
    default:
      return "Trilha";
  }
}
