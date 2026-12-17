import type { MultiplayerRoom } from "@/src/modules/multiplayer/model/multiplayer-types";

/** A room snapshot and when it arrived (epoch ms), so its round clock can still be read. */
export interface ReceivedRoom {
  room: MultiplayerRoom;
  receivedAt: number;
}

let handoff: ReceivedRoom | null = null;

/**
 * The lobby passes the room it just saw to the match page (the app's route `arguments`),
 * which then opens without waiting for a fetch. A reload has no handoff and fetches by id.
 */
export function handOffRoom(room: MultiplayerRoom) {
  handoff = { room, receivedAt: Date.now() };
}

/** The room handed off for `roomId`, if any; left in place so StrictMode's second render sees it too. */
export function handedOffRoom(roomId: number): ReceivedRoom | null {
  return handoff?.room.id === roomId ? handoff : null;
}
