"use client";

import { useCallback, useEffect, useEffectEvent, useRef, type RefObject } from "react";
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

/** Marks the guard's extra history entry, so a reload that lands on it doesn't stack another. */
const GUARD_STATE_KEY = "__cognixRoomExitGuard";

function isGuardEntry(state: unknown): boolean {
  return typeof state === "object" && state !== null && GUARD_STATE_KEY in state;
}

/**
 * Pushes a copy of the current entry (same URL). Keeping Next's own state (`__NA` and the route
 * tree) makes its patched `pushState` pass the call through untouched and its popstate handler
 * restore the same page, so landing back on the real entry doesn't navigate.
 */
function pushGuardEntry() {
  window.history.pushState({ ...window.history.state, [GUARD_STATE_KEY]: true }, "", window.location.href);
}

/**
 * Makes every way out of a live room reach the server. While `roomId` is set (the player is
 * in a room the screen still follows):
 * - internal links outside the screen (sidebar, tab bar, logo…) don't navigate; they call
 *   `onExitRequest(href)` so the screen asks with its own leave confirmation;
 * - the browser's back button asks too: an extra same-URL history entry sits on top of the
 *   room's, so back only lands on the room's own entry; the guard pushes the extra entry again
 *   right away (a second back asks again, "stay" needs nothing) and calls `onExitRequest(null)`,
 *   the same confirmation as the screen's own back arrow;
 * - closing or reloading the tab gets the browser's native prompt, and nothing is sent: a
 *   reload must keep the player in the room (the match reloads by id);
 * - unmounting anyway (a jump several entries back from the history menu, any other route
 *   change) leaves over REST, since the socket goes down with the screen.
 * `doneRef` is the screen's own "done with the room" flag, set before it navigates away (match
 * handoff, closed room, removal, confirmed leave), so those exits are never taken for an escape.
 *
 * Returns `navigateAway`: the screen's exits MUST run their navigation through it. It first steps
 * back off the extra entry, so the history ends up exactly as without the guard (a `replace`
 * swaps the room's own entry; the back arrow's `router.back()` reaches the page before the
 * room). Once the room is over without leaving the page (final ranking), back skips the extra
 * entry by itself.
 */
export function useRoomExitGuard({
  roomId,
  doneRef,
  onExitRequest,
}: {
  roomId: number | null;
  doneRef: RefObject<boolean>;
  onExitRequest: (href: string | null) => void;
}): (navigate: () => void) => void {
  const requestExit = useEffectEvent(onExitRequest);
  /** Runs once the screen is gone: a planned exit already told the server, an escape didn't. */
  const leaveIfEscaped = useEffectEvent((id: number) => {
    if (doneRef.current) return;
    // Nobody is left to tell about a failure, and an already closed room needs nothing.
    leaveMultiplayerRoom(id).catch(() => {});
  });
  const pendingLeaveRef = useRef<number | undefined>(undefined);
  /** The current history entry is the guard's extra one. */
  const onGuardEntryRef = useRef(false);
  /** The room's URL, where the extra entry was pushed. */
  const guardHrefRef = useRef("");

  const navigateAway = useCallback((navigate: () => void) => {
    if (!onGuardEntryRef.current) {
      navigate();
      return;
    }
    onGuardEntryRef.current = false;
    // Navigating from the room's own entry: Next restores the same page first, then runs this.
    window.addEventListener("popstate", () => navigate(), { once: true });
    window.history.back();
  }, []);

  const onPopState = useEffectEvent((event: PopStateEvent) => {
    if (!onGuardEntryRef.current) {
      // Forward onto an extra entry left behind.
      if (isGuardEntry(event.state) && window.location.href === guardHrefRef.current) {
        onGuardEntryRef.current = true;
      }
      return;
    }
    if (isGuardEntry(event.state)) return;
    onGuardEntryRef.current = false;
    // Several entries back at once (the history menu): the unmount fallback leaves.
    if (window.location.href !== guardHrefRef.current) return;
    if (roomId !== null && !doneRef.current) {
      pushGuardEntry();
      onGuardEntryRef.current = true;
      requestExit(null);
      return;
    }
    // The room is over and the page stays (final ranking): the extra entry is no stop.
    window.history.back();
  });

  useEffect(() => {
    // For the screen's whole life: the extra entry can outlive the live room.
    const listener = (event: PopStateEvent) => onPopState(event);
    window.addEventListener("popstate", listener);
    return () => window.removeEventListener("popstate", listener);
  }, []);

  useEffect(() => {
    // Once per mount (StrictMode's second run finds the entry already there).
    if (roomId === null || doneRef.current || onGuardEntryRef.current) return;
    guardHrefRef.current = window.location.href;
    // A reload on the extra entry keeps it: no second one on top.
    if (!isGuardEntry(window.history.state)) pushGuardEntry();
    onGuardEntryRef.current = true;
  }, [roomId, doneRef]);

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

  return navigateAway;
}
