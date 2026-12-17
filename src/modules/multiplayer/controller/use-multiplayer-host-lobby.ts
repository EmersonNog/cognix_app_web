"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/src/lib/api-client";
import { auth } from "@/src/lib/firebase";
import { LOBBY_SYNC_TIMING } from "@/src/modules/multiplayer/controller/multiplayer-room-sync";
import { handOffRoom } from "@/src/modules/multiplayer/controller/multiplayer-room-handoff";
import { showMultiplayerToast } from "@/src/modules/multiplayer/controller/multiplayer-toast";
import { useRoomExitGuard, type RoomExitRequest } from "@/src/modules/multiplayer/controller/use-room-exit-guard";
import { useRoomSync } from "@/src/modules/multiplayer/controller/use-room-sync";
import { createMultiplayerRoom } from "@/src/modules/multiplayer/model/multiplayer-api";
import {
  MULTIPLAYER_REQUEST_ERRORS,
  humanizeMultiplayerError,
  isRoomNotFoundError,
} from "@/src/modules/multiplayer/model/multiplayer-errors";
import {
  MULTIPLAYER_EXIT_HREF,
  backFromMultiplayer,
  multiplayerMatchHref,
} from "@/src/modules/multiplayer/model/multiplayer-routes";
import {
  MULTIPLAYER_TEXT,
  type MultiplayerParticipant,
  type MultiplayerRoom,
} from "@/src/modules/multiplayer/model/multiplayer-types";

export type HostLobbyPhase = "loading" | "locked" | "error" | "ready";

/**
 * Host side of a room (pages/multiplayer/lobby): creates it on open, keeps the
 * participant list live, removes players, starts the match and closes the room.
 */
export function useMultiplayerHostLobby() {
  const router = useRouter();
  const [phase, setPhase] = useState<HostLobbyPhase>("loading");
  const [room, setRoom] = useState<MultiplayerRoom | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [starting, setStarting] = useState(false);
  const [removingIds, setRemovingIds] = useState<number[]>([]);
  const [closeRequest, setCloseRequest] = useState<RoomExitRequest | null>(null);
  const [closing, setClosing] = useState(false);
  /** The page is done with the room (match opened, room closed or left): sync stops. */
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const createdRef = useRef(false);

  const navigateAway = useRoomExitGuard({
    roomId: room?.status === "waiting" && !done ? room.id : null,
    doneRef,
    onExitRequest: (href) => {
      if (!closing) setCloseRequest({ href });
    },
  });

  const finish = useCallback(
    (navigate: () => void) => {
      if (doneRef.current) return;
      doneRef.current = true;
      setDone(true);
      navigateAway(navigate);
    },
    [navigateAway],
  );

  const openMatch = useCallback(
    (started: MultiplayerRoom) =>
      finish(() => {
        handOffRoom(started);
        router.replace(multiplayerMatchHref(started.id));
      }),
    [finish, router],
  );

  const create = useCallback(() => {
    createMultiplayerRoom(auth.currentUser?.displayName)
      .then((created) => {
        setRoom(created);
        setPhase("ready");
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.isSubscriptionRequired) {
          setPhase("locked");
          return;
        }
        setErrorMessage(humanizeMultiplayerError(error, MULTIPLAYER_REQUEST_ERRORS.create));
        setPhase("error");
      });
  }, []);

  useEffect(() => {
    // One room per visit, even when StrictMode runs the effect twice.
    if (createdRef.current) return;
    createdRef.current = true;
    create();
  }, [create]);

  const { syncRef, interrupted, graceSeconds } = useRoomSync({
    room,
    enabled: !done,
    timing: LOBBY_SYNC_TIMING,
    reconnectMessage: MULTIPLAYER_TEXT.reconnectSuccess,
    onRoom: (next) => {
      setRoom(next);
      if (next.status === "in_progress") openMatch(next);
    },
    // Only the host's own absence closes a room: nothing to tell them, just leave.
    onClosed: () => finish(() => router.replace(MULTIPLAYER_EXIT_HREF)),
    onExpired: () => finish(() => router.replace(MULTIPLAYER_EXIT_HREF)),
  });

  function retry() {
    setPhase("loading");
    setErrorMessage("");
    create();
  }

  async function refresh() {
    if (!room || refreshing) return;
    if (room.status === "in_progress") {
      openMatch(room);
      return;
    }
    setRefreshing(true);
    await syncRef.current?.refresh();
    setRefreshing(false);
  }

  async function remove(participant: MultiplayerParticipant) {
    const sync = syncRef.current;
    if (!sync || participant.isHost) return;
    setRemovingIds((ids) => [...ids, participant.id]);
    try {
      await sync.removeParticipant(participant.id);
    } catch (error) {
      showMultiplayerToast(humanizeMultiplayerError(error, MULTIPLAYER_REQUEST_ERRORS.remove));
    } finally {
      setRemovingIds((ids) => ids.filter((id) => id !== participant.id));
    }
  }

  async function start() {
    const sync = syncRef.current;
    if (!sync || !room || room.status !== "waiting" || room.participants.length < 2 || starting) return;
    setStarting(true);
    try {
      openMatch(await sync.startMatch());
    } catch (error) {
      showMultiplayerToast(humanizeMultiplayerError(error, MULTIPLAYER_REQUEST_ERRORS.start), "error");
      setStarting(false);
    }
  }

  /** Back arrow: a waiting room asks before closing for everyone. */
  function back() {
    if (closing) return;
    if (!room || room.status === "in_progress") {
      finish(() => backFromMultiplayer(router));
      return;
    }
    setCloseRequest({ href: null });
  }

  async function confirmClose() {
    const href = closeRequest?.href ?? null;
    setClosing(true);
    try {
      await syncRef.current?.leave();
    } catch (error) {
      if (!isRoomNotFoundError(error)) {
        setClosing(false);
        setCloseRequest(null);
        showMultiplayerToast(humanizeMultiplayerError(error, MULTIPLAYER_REQUEST_ERRORS.leave));
        return;
      }
    }
    finish(() => (href ? router.push(href) : backFromMultiplayer(router)));
  }

  return {
    phase,
    room,
    errorMessage,
    refreshing,
    starting,
    removingIds,
    confirmingClose: closeRequest !== null,
    closing,
    interrupted,
    graceSeconds,
    retry,
    refresh,
    remove,
    start,
    back,
    confirmClose,
    cancelClose: () => setCloseRequest(null),
  };
}
