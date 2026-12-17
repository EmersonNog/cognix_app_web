import { api } from "@/src/lib/api-client";
import { parseMultiplayerAnswerResult, parseMultiplayerRoom } from "@/src/modules/multiplayer/model/multiplayer-parsers";
import {
  MULTIPLAYER_MAX_PARTICIPANTS,
  type MultiplayerAnswerResult,
  type MultiplayerRoom,
} from "@/src/modules/multiplayer/model/multiplayer-types";

/** REST side of the multiplayer API (lib/services/multiplayer/requests.dart). */

/** Firebase display name, sent only when set (the API falls back to the account name). */
function withDisplayName(body: Record<string, unknown>, displayName: string | null | undefined) {
  const name = displayName?.trim();
  return name ? { ...body, display_name: name } : body;
}

export function createMultiplayerRoom(displayName: string | null | undefined): Promise<MultiplayerRoom> {
  return api
    .post<unknown>("/multiplayer/rooms", withDisplayName({ max_participants: MULTIPLAYER_MAX_PARTICIPANTS }, displayName))
    .then(parseMultiplayerRoom);
}

export function joinMultiplayerRoom(pin: string, displayName: string | null | undefined): Promise<MultiplayerRoom> {
  return api
    .post<unknown>("/multiplayer/rooms/join", withDisplayName({ pin: pin.trim() }, displayName))
    .then(parseMultiplayerRoom);
}

export function fetchMultiplayerRoom(roomId: number): Promise<MultiplayerRoom> {
  return api.get<unknown>(`/multiplayer/rooms/${roomId}`).then(parseMultiplayerRoom);
}

/** Host only; the DELETE answers nothing useful, so the room is read again. */
export async function removeMultiplayerParticipant(roomId: number, participantId: number): Promise<MultiplayerRoom> {
  await api.delete<unknown>(`/multiplayer/rooms/${roomId}/participants/${participantId}`);
  return fetchMultiplayerRoom(roomId);
}

/** A host leaving closes the room for everyone. */
export async function leaveMultiplayerRoom(roomId: number): Promise<void> {
  await api.post<unknown>(`/multiplayer/rooms/${roomId}/leave`, {});
}

export function startMultiplayerRoom(roomId: number): Promise<MultiplayerRoom> {
  return api.post<unknown>(`/multiplayer/rooms/${roomId}/start`, {}).then(parseMultiplayerRoom);
}

export function submitMultiplayerAnswer(
  roomId: number,
  questionId: number,
  selectedLetter: string,
): Promise<MultiplayerAnswerResult> {
  return api
    .post<unknown>(`/multiplayer/rooms/${roomId}/answers`, { question_id: questionId, selected_letter: selectedLetter })
    .then(parseMultiplayerAnswerResult);
}

/** `ws(s)://…/multiplayer/rooms/{id}/ws?token=…`, from the REST base URL. */
export function multiplayerSocketUrl(roomId: number, token: string): string {
  const base = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/^http/, "ws");
  return `${base}/multiplayer/rooms/${roomId}/ws?${new URLSearchParams({ token })}`;
}
