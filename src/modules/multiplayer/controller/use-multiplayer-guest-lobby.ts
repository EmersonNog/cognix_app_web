"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/src/lib/api-client";
import { auth } from "@/src/lib/firebase";
import { LOBBY_SYNC_TIMING } from "@/src/modules/multiplayer/controller/multiplayer-room-sync";
import { handOffRoom } from "@/src/modules/multiplayer/controller/multiplayer-room-handoff";
import { showMultiplayerToast } from "@/src/modules/multiplayer/controller/multiplayer-toast";
import { useRoomExitGuard, type RoomExitRequest } from "@/src/modules/multiplayer/controller/use-room-exit-guard";
import { useRoomSync } from "@/src/modules/multiplayer/controller/use-room-sync";
import { joinMultiplayerRoom } from "@/src/modules/multiplayer/model/multiplayer-api";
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
  MULTIPLAYER_PIN_LENGTH,
  MULTIPLAYER_TEXT,
  isRoomParticipant,
  type MultiplayerRoom,
} from "@/src/modules/multiplayer/model/multiplayer-types";

/**
 * Player side of a room (pages/multiplayer/join_pin): PIN form, then the lobby
 * until the host starts (the match opens by itself), removes them or closes it.
 */
export function useMultiplayerGuestLobby() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [joining, setJoining] = useState(false);
  const [locked, setLocked] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [room, setRoom] = useState<MultiplayerRoom | null>(null);
  const [wasRemoved, setWasRemoved] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [leaveRequest, setLeaveRequest] = useState<RoomExitRequest | null>(null);
  const [leaving, setLeaving] = useState(false);
  /** The page is done with the room (match opened, removed, closed or left): sync stops. */
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);

  const navigateAway = useRoomExitGuard({
    roomId: room?.status === "waiting" && !wasRemoved && !done ? room.id : null,
    doneRef,
    onExitRequest: (href) => {
      if (!leaving) setLeaveRequest({ href });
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

  /** Ends the room screen with an error toast; `href` is the link the player was heading to, if any. */
  const goHomeWith = useCallback(
    (message: string, href: string | null = null) =>
      finish(() => {
        showMultiplayerToast(message, "error");
        if (href) router.push(href);
        else router.replace(MULTIPLAYER_EXIT_HREF);
      }),
    [finish, router],
  );

  /** A new room snapshot: the match opens by itself, a removal sends the player home. */
  const applyRoom = useCallback(
    (next: MultiplayerRoom) => {
      const removed = !isRoomParticipant(next, auth.currentUser?.uid);
      setRoom(next);
      setWasRemoved(removed);
      if (next.status === "in_progress") {
        finish(() => {
          handOffRoom(next);
          router.replace(multiplayerMatchHref(next.id));
        });
        return;
      }
      if (removed) goHomeWith(MULTIPLAYER_TEXT.removedFromRoom);
    },
    [finish, goHomeWith, router],
  );

  const { syncRef, interrupted, graceSeconds } = useRoomSync({
    room,
    enabled: !done,
    timing: LOBBY_SYNC_TIMING,
    reconnectMessage: MULTIPLAYER_TEXT.roomReconnectSuccess,
    onRoom: applyRoom,
    onClosed: () => goHomeWith(MULTIPLAYER_TEXT.hostClosedRoom),
    onExpired: () => finish(() => router.replace(MULTIPLAYER_EXIT_HREF)),
  });

  const canJoin = pin.trim().length === MULTIPLAYER_PIN_LENGTH && !joining;

  function changePin(value: string) {
    setPin(value.replace(/\D/g, "").slice(0, MULTIPLAYER_PIN_LENGTH));
    setErrorMessage(null);
    setLocked(false);
  }

  async function join() {
    if (!canJoin) return;
    setJoining(true);
    setErrorMessage(null);
    setLocked(false);
    try {
      applyRoom(await joinMultiplayerRoom(pin, auth.currentUser?.displayName));
    } catch (error) {
      if (error instanceof ApiError && error.isSubscriptionRequired) setLocked(true);
      else setErrorMessage(humanizeMultiplayerError(error, MULTIPLAYER_REQUEST_ERRORS.join));
    } finally {
      setJoining(false);
    }
  }

  async function refresh() {
    if (!room || refreshing || wasRemoved) return;
    if (room.status === "in_progress") {
      applyRoom(room);
      return;
    }
    setRefreshing(true);
    await syncRef.current?.refresh();
    setRefreshing(false);
  }

  /** Back arrow: inside a waiting room it is the same as "Sair da sala". */
  function back() {
    if (leaving) return;
    if (!room || room.status === "in_progress" || wasRemoved) {
      finish(() => backFromMultiplayer(router));
      return;
    }
    setLeaveRequest({ href: null });
  }

  async function confirmLeave() {
    const href = leaveRequest?.href ?? null;
    setLeaving(true);
    try {
      await syncRef.current?.leave();
    } catch (error) {
      setLeaving(false);
      setLeaveRequest(null);
      if (isRoomNotFoundError(error)) goHomeWith(MULTIPLAYER_TEXT.hostClosedRoom, href);
      else showMultiplayerToast(humanizeMultiplayerError(error, MULTIPLAYER_REQUEST_ERRORS.leave), "error");
      return;
    }
    finish(() => (href ? router.push(href) : backFromMultiplayer(router)));
  }

  return {
    pin,
    canJoin,
    joining,
    locked,
    errorMessage,
    room,
    wasRemoved,
    refreshing,
    confirmingLeave: leaveRequest !== null,
    leaving,
    interrupted,
    graceSeconds,
    changePin,
    join,
    refresh,
    back,
    leave: () => setLeaveRequest({ href: null }),
    confirmLeave,
    cancelLeave: () => setLeaveRequest(null),
  };
}
