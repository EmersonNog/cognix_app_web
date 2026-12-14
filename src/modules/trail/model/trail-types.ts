/** Unlock state of a trail unit or checkpoint, as computed by the API (app's TrailItemState). */
export type TrailItemState = "done" | "current" | "available" | "locked" | "passed";

export interface TrailUnit {
  type: "unit";
  id: string;
  title: string;
  state: TrailItemState;
  /** 1-based position inside its block. */
  index: number;
  answered: number;
  total: number;
  /** Rounds of 10 questions (the last one may be shorter). */
  rounds: number;
  /** Linguagens unit that depends on the chosen foreign language. */
  isLanguageUnit: boolean;
}

export interface TrailCheckpoint {
  type: "checkpoint";
  id: string;
  title: string;
  state: TrailItemState;
  bestCorrect: number | null;
}

export type TrailItem = TrailUnit | TrailCheckpoint;

export type TrailLanguage = "ingles" | "espanhol";

/** `GET /trails/{slug}`. */
export interface TrailDetail {
  slug: string;
  /** Full area name, used as the session discipline. */
  title: string;
  shortTitle: string;
  /** Null until the student picks Inglês or Espanhol. */
  language: TrailLanguage | null;
  items: TrailItem[];
}

/** One area of `GET /trails` (area picker). */
export interface TrailSummary {
  slug: string;
  title: string;
  shortTitle: string;
  unitsTotal: number;
  unitsDone: number;
  currentUnitTitle: string | null;
}

/** `POST /trails/{slug}/checkpoints/{id}/result`. */
export interface TrailCheckpointResult {
  passed: boolean;
  bestCorrect: number;
}

/** A checkpoint has 10 questions and passes with 7 (app's trailCheckpointSize / PassMark). */
export const TRAIL_CHECKPOINT_SIZE = 10;
export const TRAIL_CHECKPOINT_PASS_MARK = 7;
