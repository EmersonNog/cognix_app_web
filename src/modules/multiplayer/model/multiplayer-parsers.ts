import { isJsonObject } from "@/src/lib/json";
import {
  MULTIPLAYER_MAX_PARTICIPANTS,
  MULTIPLAYER_ROUND_SECONDS,
  type MultiplayerAnswerResult,
  type MultiplayerParticipant,
  type MultiplayerRoom,
  type MultiplayerRoomStatus,
} from "@/src/modules/multiplayer/model/multiplayer-types";

/** Snake_case API payloads → models, with the app's fallbacks (lib/services/multiplayer/parsers.dart). */

const STATUSES: readonly MultiplayerRoomStatus[] = ["waiting", "in_progress", "finished", "closed"];

function int(raw: unknown, fallback = 0): number {
  if (raw === null || raw === undefined || raw === "" || typeof raw === "boolean") return fallback;
  const value = Number(raw);
  return Number.isInteger(value) ? value : fallback;
}

function text(raw: unknown, fallback = ""): string {
  const value = raw === null || raw === undefined ? "" : String(raw).trim();
  return value || fallback;
}

function optionalBool(raw: unknown): boolean | null {
  if (typeof raw === "boolean") return raw;
  const value = text(raw).toLowerCase();
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  return null;
}

/**
 * API timestamps (Python `isoformat()`, microseconds and `+00:00`) as epoch ms.
 * The fraction is cut to milliseconds and a missing offset reads as UTC.
 */
export function parseApiTime(raw: unknown): number | null {
  const value = text(raw);
  if (!value) return null;
  const normalized = value
    .replace(" ", "T")
    .replace(/(\.\d{3})\d+/, "$1")
    .replace(/(T[\d:.]+)$/, "$1Z");
  const time = Date.parse(normalized);
  return Number.isNaN(time) ? null : time;
}

function parseParticipant(raw: Record<string, unknown>): MultiplayerParticipant {
  return {
    id: int(raw.id),
    firebaseUid: text(raw.firebase_uid),
    name: text(raw.display_name, "Jogador"),
    isHost: text(raw.role, "player") === "host",
    score: int(raw.score ?? raw.points),
    correctAnswers: int(raw.correct_answers),
    answeredCurrentQuestion: optionalBool(raw.answered_current_question ?? raw.has_answered) ?? false,
  };
}

function parseParticipants(raw: unknown): MultiplayerParticipant[] {
  return Array.isArray(raw) ? raw.filter(isJsonObject).map(parseParticipant) : [];
}

function parseQuestionIds(raw: Record<string, unknown>): number[] {
  const list = raw.question_ids ?? raw.match_question_ids ?? raw.questions;
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => (isJsonObject(item) ? int(item.id ?? item.question_id) : int(item)))
    .filter((id) => id > 0);
}

function parseStatus(raw: unknown): MultiplayerRoomStatus {
  const value = text(raw, "waiting");
  return STATUSES.find((status) => status === value) ?? "waiting";
}

export function parseMultiplayerRoom(raw: unknown): MultiplayerRoom {
  const payload = isJsonObject(raw) ? raw : {};
  return {
    id: int(payload.id),
    pin: text(payload.pin),
    hostFirebaseUid: text(payload.host_firebase_uid),
    status: parseStatus(payload.status),
    maxParticipants: int(payload.max_participants, MULTIPLAYER_MAX_PARTICIPANTS),
    participants: parseParticipants(payload.participants),
    ranking: parseParticipants(payload.ranking),
    questionIds: parseQuestionIds(payload),
    currentQuestionIndex: int(payload.current_question_index ?? payload.current_round_index),
    roundDurationSeconds: int(payload.round_duration_seconds, MULTIPLAYER_ROUND_SECONDS),
    serverTime: parseApiTime(payload.server_time),
    roundStartedAt: parseApiTime(payload.round_started_at),
  };
}

/** `POST /answers` (or `submit_answer`): the verdict plus the room, nested or flat. */
export function parseMultiplayerAnswerResult(raw: unknown): MultiplayerAnswerResult {
  const payload = isJsonObject(raw) ? raw : {};
  const correctLetter = text(payload.correct_letter ?? payload.answer_key);
  const score = int(payload.score ?? payload.points, Number.NaN);
  return {
    room: parseMultiplayerRoom(isJsonObject(payload.room) ? payload.room : payload),
    isCorrect: optionalBool(payload.is_correct),
    correctLetter: correctLetter || null,
    score: Number.isNaN(score) ? null : score,
  };
}
