"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { MultiplayerRoomSync, type RoomSyncTiming } from "@/src/modules/multiplayer/controller/multiplayer-room-sync";
import { showMultiplayerToast } from "@/src/modules/multiplayer/controller/multiplayer-toast";
import {
  MULTIPLAYER_CONNECTION_GRACE_SECONDS,
  type MultiplayerRoom,
} from "@/src/modules/multiplayer/model/multiplayer-types";

/** The app shows the "back online" message at most once every 6 s. */
const RECONNECT_NOTICE_GAP_MS = 6_000;

/**
 * Keeps one `MultiplayerRoomSync` alive while the screen shows `room` and `enabled` holds,
 * and runs the screens' shared connection grace (`_connectionGraceSeconds`): once the room
 * can't be reached the countdown starts, coming back clears it with `reconnectMessage`, and
 * at zero the sync stops and `onExpired` runs.
 */
export function useRoomSync({
  room,
  enabled,
  timing,
  reconnectMessage,
  onRoom,
  onClosed,
  onExpired,
}: {
  room: MultiplayerRoom | null;
  enabled: boolean;
  timing: RoomSyncTiming;
  reconnectMessage: string;
  onRoom: (room: MultiplayerRoom) => void;
  onClosed: () => void;
  onExpired: () => void;
}) {
  const syncRef = useRef<MultiplayerRoomSync | null>(null);
  const lastNoticeRef = useRef(0);
  const [interruptedAt, setInterruptedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const roomId = room?.id ?? null;
  const active = enabled && roomId !== null;

  const handleRoom = useEffectEvent(onRoom);
  const handleClosed = useEffectEvent(onClosed);
  const handleExpired = useEffectEvent(onExpired);
  const startingRoom = useEffectEvent(() => room);
  const handleOnline = useEffectEvent((online: boolean) => {
    if (!online) {
      setInterruptedAt((previous) => previous ?? Date.now());
      return;
    }
    setInterruptedAt(null);
    const at = Date.now();
    if (at - lastNoticeRef.current < RECONNECT_NOTICE_GAP_MS) return;
    lastNoticeRef.current = at;
    showMultiplayerToast(reconnectMessage, "success");
  });

  useEffect(() => {
    const initial = startingRoom();
    if (!active || roomId === null || !initial) return;
    const sync = new MultiplayerRoomSync(roomId, timing, {
      onRoom: (next) => handleRoom(next),
      onClosed: () => handleClosed(),
      onOnlineChange: (online) => handleOnline(online),
    });
    syncRef.current = sync;
    sync.start(initial);
    return () => {
      sync.stop();
      if (syncRef.current === sync) syncRef.current = null;
    };
  }, [active, roomId, timing]);

  useEffect(() => {
    if (!active || interruptedAt === null) return;
    const id = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      if (at - interruptedAt < MULTIPLAYER_CONNECTION_GRACE_SECONDS * 1000) return;
      window.clearInterval(id);
      syncRef.current?.stop();
      handleExpired();
    }, 250);
    return () => window.clearInterval(id);
  }, [active, interruptedAt]);

  const interrupted = active && interruptedAt !== null;
  const elapsed = interruptedAt === null ? 0 : Math.max(0, Math.floor((now - interruptedAt) / 1000));
  return {
    /** The live sync, for actions and manual refreshes (null before the room exists or once stopped). */
    syncRef,
    interrupted,
    graceSeconds: Math.max(0, MULTIPLAYER_CONNECTION_GRACE_SECONDS - elapsed),
  };
}
