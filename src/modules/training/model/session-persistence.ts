import { api } from "@/src/lib/api-client";
import { auth } from "@/src/lib/firebase";
import { parseTrainingSessionSnapshot } from "@/src/modules/training/model/training-parsers";
import type {
  SubjectStatus,
  TrainingSessionMode,
  TrainingSessionSnapshot,
} from "@/src/modules/training/model/training-types";

/** Version of the app's session payload (training_session_state_codec.dart). */
export const STATE_VERSION = 2;

const LOCAL_PREFIX = "cognix_session:";
/** Before keys were per account: one browser shared rounds across accounts. */
const UNSCOPED_PREFIX = "cognix_session_";

/**
 * One slot per account, like the app's scoped preference keys
 * (SharedPreferencesStore.resolveScopedKey): on a shared computer, a round
 * left by one account must never show up for another. No signed-in user, no
 * local copy.
 */
function localKey(discipline: string, subcategory: string): string | null {
  const uid = auth.currentUser?.uid;
  return uid ? `${LOCAL_PREFIX}${uid}:${discipline}:${subcategory}` : null;
}

/** Drops copies saved before keys were per account (unknown owner). */
function dropUnscopedCopies() {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key?.startsWith(UNSCOPED_PREFIX)) localStorage.removeItem(key);
  }
}

/* ── localStorage ── */

export function readLocal(discipline: string, subcategory: string): TrainingSessionSnapshot | null {
  if (typeof window === "undefined") return null;
  const key = localKey(discipline, subcategory);
  if (!key) return null;
  try {
    dropUnscopedCopies();
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const snapshot = parseTrainingSessionSnapshot(JSON.parse(raw));
    return snapshot?.discipline === discipline && snapshot.subcategory === subcategory ? snapshot : null;
  } catch {
    return null;
  }
}

export function writeLocal(snapshot: TrainingSessionSnapshot) {
  if (typeof window === "undefined") return;
  const key = localKey(snapshot.discipline, snapshot.subcategory);
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(snapshot));
  } catch {
    // Quota exceeded: an older copy must not win over the server's on the next visit.
    try {
      localStorage.removeItem(key);
    } catch { /* ignore */ }
  }
}

export function clearLocal(discipline: string, subcategory: string) {
  if (typeof window === "undefined") return;
  const key = localKey(discipline, subcategory);
  if (!key) return;
  try {
    localStorage.removeItem(key);
  } catch { /* ignore */ }
}

/* ── Remote API ── */

/** The server's copy; null when there is none (404) or it could not be read. */
export async function fetchRemoteSession(
  discipline: string,
  subcategory: string,
): Promise<TrainingSessionSnapshot | null> {
  try {
    const params = new URLSearchParams({ discipline, subcategory });
    const res = await api.get<{ state?: unknown }>(`/sessions?${params}`);
    const snapshot = parseTrainingSessionSnapshot(res?.state);
    return snapshot?.discipline === discipline && snapshot.subcategory === subcategory ? snapshot : null;
  } catch {
    return null;
  }
}

/**
 * Saves the snapshot on the server. The API validates the app's schema and
 * forbids unknown keys, so the local-only parts (question bodies, the
 * finished answer sheet) are left out.
 */
export async function saveRemoteSession(snapshot: TrainingSessionSnapshot): Promise<void> {
  try {
    await api.post("/sessions", {
      discipline: snapshot.discipline,
      subcategory: snapshot.subcategory,
      state: toRemoteState(snapshot),
    });
  } catch { /* best-effort */ }
}

function toRemoteState(snapshot: TrainingSessionSnapshot): TrainingSessionSnapshot {
  const remote = { ...snapshot };
  if (remote.completed) delete remote.review;
  else delete remote.questions;
  return remote;
}

export async function deleteRemoteSession(discipline: string, subcategory: string): Promise<void> {
  try {
    const params = new URLSearchParams({ discipline, subcategory });
    await api.delete(`/sessions?${params}`);
  } catch { /* best-effort */ }
}

/** Newest snapshot (local or server) of a subcategory, as the app's readLatestTrainingSessionSnapshot. */
export async function readLatestSession(
  discipline: string,
  subcategory: string,
): Promise<TrainingSessionSnapshot | null> {
  const local = readLocal(discipline, subcategory);
  const remote = await fetchRemoteSession(discipline, subcategory);
  if (!local) return remote;
  if (!remote) return local;
  return remote.savedAt > local.savedAt ? remote : local;
}

/** Mode of a snapshot; the finished result's mode wins over the top-level key. */
export function snapshotMode(snapshot: TrainingSessionSnapshot): TrainingSessionMode {
  return (snapshot.completed ? snapshot.result.mode : undefined) ?? snapshot.mode ?? "full";
}

/**
 * Subject cover tag (subjects_tab/helpers.dart `_statusFromProgress`): a
 * finished simulado is "Concluída"; any answer in the saved session is "Em
 * andamento". A finished round or review is not a finished simulado.
 */
export function subjectStatusFromSnapshot(snapshot: TrainingSessionSnapshot | null): SubjectStatus {
  if (!snapshot) return "available";
  if (snapshot.completed) return snapshotMode(snapshot) === "full" ? "completed" : "available";
  return Object.keys(snapshot.lastSubmitted).length > 0 ? "inProgress" : "available";
}
