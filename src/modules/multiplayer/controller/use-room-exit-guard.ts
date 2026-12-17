"use client";

import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { leaveMultiplayerRoom } from "@/src/modules/multiplayer/model/multiplayer-api";

/** An open leave confirmation; `href` is the in-app link that opened it (null: the screen's own exit). */
export interface RoomExitRequest {
  href: string | null;
}

/** The in-app path a plain click on an internal link would open; null when the click isn't one. */
function internalLinkHref(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  // Modified clicks open new tabs/windows or download: the player stays in the room.
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return null;
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download")) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  const url = new URL(anchor.href);
  if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Makes every way out of a live room reach the server. While `roomId` is set (the player is
 * in a room the screen still follows):
 * - internal links outside the screen (sidebar, tab bar, logo…) don't navigate; they call
 *   `onExitRequest(href)` so the screen asks with its own leave confirmation;
 * - closing or reloading the tab gets the browser's native prompt, and nothing is sent: a
 *   reload must keep the player in the room (the match reloads by id);
 * - unmounting anyway (browser back/forward, any other route change) leaves over REST, since
 *   the socket goes down with the screen.
 * `doneRef` is the screen's own "done with the room" flag, set before it navigates away (match
 * handoff, closed room, removal, confirmed leave), so those exits are never taken for an escape.
 */
export function useRoomExitGuard({
  roomId,
  doneRef,
  onExitRequest,
}: {
  roomId: number | null;
  doneRef: RefObject<boolean>;
  onExitRequest: (href: string) => void;
}) {
  const requestExit = useEffectEvent(onExitRequest);
  /** Runs once the screen is gone: a planned exit already told the server, an escape didn't. */
  const leaveIfEscaped = useEffectEvent((id: number) => {
    if (doneRef.current) return;
    // Nobody is left to tell about a failure, and an already closed room needs nothing.
    leaveMultiplayerRoom(id).catch(() => {});
  });
  const pendingLeaveRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (roomId === null) return;
    // Capture phase: runs before the link's own handlers. Next's `Link` skips a prevented click,
    // and propagation goes on so the link's other handlers still run (the phone "Mais" sheet
    // closes itself that way instead of staying open under the confirmation).
    const onClick = (event: MouseEvent) => {
      if (doneRef.current) return;
      const href = internalLinkHref(event);
      if (!href) return;
      event.preventDefault();
      requestExit(href);
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (doneRef.current) return;
      event.preventDefault();
      // Older browsers only prompt when `returnValue` is set.
      event.returnValue = "";
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [roomId, doneRef]);

  useEffect(() => {
    // A cleanup followed by a new run (StrictMode's double effect, the room ending) isn't an unmount.
    window.clearTimeout(pendingLeaveRef.current);
    if (roomId === null) return;
    return () => {
      pendingLeaveRef.current = window.setTimeout(() => leaveIfEscaped(roomId), 0);
    };
  }, [roomId]);
}
