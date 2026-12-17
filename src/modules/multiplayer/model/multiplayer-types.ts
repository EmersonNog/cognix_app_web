/** Web twin of the app's multiplayer models (lib/services/multiplayer/models.dart). */

/** `waiting` → `in_progress` → `finished`; `closed` only in the snapshot sent when the host ends the room. */
export type MultiplayerRoomStatus = "waiting" | "in_progress" | "finished" | "closed";

export interface MultiplayerParticipant {
  /** Participant row id (what the host removes), not the user id. */
  id: number;
  firebaseUid: string;
  /** `display_name`, "Jogador" when empty. */
  name: string;
  isHost: boolean;
  score: number;
  correctAnswers: number;
  answeredCurrentQuestion: boolean;
}

export interface MultiplayerRoom {
  id: number;
  pin: string;
  hostFirebaseUid: string;
  status: MultiplayerRoomStatus;
  maxParticipants: number;
  /** Joined players, in join order. */
  participants: MultiplayerParticipant[];
  /** Same players, best first (empty before the API ranks them). */
  ranking: MultiplayerParticipant[];
  /** The match's questions, empty until it starts. */
  questionIds: number[];
  currentQuestionIndex: number;
  roundDurationSeconds: number;
  /** Server clock when the snapshot was built (epoch ms), to read the round clock without skew. */
  serverTime: number | null;
  roundStartedAt: number | null;
}

export interface MultiplayerAnswerResult {
  room: MultiplayerRoom;
  /** Null when the question has no answer key. */
  isCorrect: boolean | null;
  correctLetter: string | null;
  score: number | null;
}

/** Rules fixed by the API: players per room and seconds per question. */
export const MULTIPLAYER_MAX_PARTICIPANTS = 10;
export const MULTIPLAYER_ROUND_SECONDS = 60;
export const MULTIPLAYER_PIN_LENGTH = 6;
/** Seconds a room waits for a lost connection before sending the player home. */
export const MULTIPLAYER_CONNECTION_GRACE_SECONDS = 60;

/** Toasts shared by the lobbies and the match (pages/multiplayer/shared/text.dart). */
export const MULTIPLAYER_TEXT = {
  reconnectSuccess: "Sua conexão foi restabelecida.",
  roomReconnectSuccess: "Conexão restabelecida. A sala está sincronizada novamente.",
  removedFromRoom: "Você foi removido da sala.",
  removedFromMatch: "Você foi removido da partida.",
  hostClosedRoom: "O criador encerrou a sala.",
  hostClosedMatch: "O criador encerrou a partida.",
} as const;

export function isRoomParticipant(room: MultiplayerRoom, firebaseUid: string | null | undefined): boolean {
  const uid = firebaseUid?.trim();
  return !!uid && room.participants.some((participant) => participant.firebaseUid === uid);
}

export function isRoomHost(room: MultiplayerRoom, firebaseUid: string | null | undefined): boolean {
  const uid = firebaseUid?.trim();
  return !!uid && room.hostFirebaseUid === uid;
}

/** Highest score first; ties by correct answers, then name (match_participants_panel.dart `_byScore`). */
export function sortByScore(participants: MultiplayerParticipant[]): MultiplayerParticipant[] {
  return [...participants].sort(
    (a, b) =>
      b.score - a.score ||
      b.correctAnswers - a.correctAnswers ||
      a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
  );
}

/** The player's own points in `room`, if they are in it. */
export function participantScore(room: MultiplayerRoom, firebaseUid: string | null | undefined): number | null {
  const uid = firebaseUid?.trim();
  if (!uid) return null;
  return room.participants.find((participant) => participant.firebaseUid === uid)?.score ?? null;
}

/**
 * Local time (epoch ms) when the current round ends: the seconds left on the server
 * clock (`server_time − round_started_at`), counted from when the snapshot arrived.
 */
export function roundDeadline(room: MultiplayerRoom, receivedAt: number): number {
  const duration = room.roundDurationSeconds;
  if (room.roundStartedAt === null) return receivedAt + duration * 1000;
  const elapsed = (room.serverTime ?? receivedAt) - room.roundStartedAt;
  const left = Math.min(duration * 1000, Math.max(0, duration * 1000 - elapsed));
  return receivedAt + left;
}

/** Whole seconds left until `deadline`, within the round length. */
export function secondsLeft(deadline: number, now: number, roundSeconds: number): number {
  return Math.min(roundSeconds, Math.max(0, Math.ceil((deadline - now) / 1000)));
}

/** `m:ss` of the match countdown (match_header.dart). */
export function formatRoundClock(seconds: number): string {
  const safe = Math.max(0, seconds);
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}
