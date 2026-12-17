"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { hydratePomodoro, usePomodoro } from "@/src/modules/pomodoro/controller/pomodoro-store";
import { POMODORO_PHASE_LABEL, formatPomodoroClock } from "@/src/modules/pomodoro/model/pomodoro-types";

const PILL_WIDTH = 118;
const PILL_HEIGHT = 44;
const MARGIN = 16;
/** Pointer travel (px) after which a press is a drag, not a click. */
const DRAG_SLOP = 4;

function clampPosition(x: number, y: number) {
  return {
    x: Math.min(Math.max(x, MARGIN), window.innerWidth - PILL_WIDTH - MARGIN),
    y: Math.min(Math.max(y, MARGIN), window.innerHeight - PILL_HEIGHT - MARGIN),
  };
}

/**
 * Global part of the Pomodoro, mounted by the app shell: loads the user's
 * timer, shows its messages anywhere and, while it runs away from /pomodoro,
 * the draggable pill of `TrainingPomodoroGlobalIndicator`.
 */
export function PomodoroHost({ uid }: { uid: string }) {
  const pomodoro = usePomodoro();
  const pathname = usePathname();
  const router = useRouter();
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(null);

  useEffect(() => {
    hydratePomodoro(uid);
  }, [uid]);

  const showPill = pomodoro.snapshot.isRunning && pathname !== "/pomodoro";
  const phaseLabel = POMODORO_PHASE_LABEL[pomodoro.snapshot.phase];
  const clock = formatPomodoroClock(pomodoro.remainingSeconds);

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    drag.current = { startX: event.clientX, startY: event.clientY, originX: rect.left, originY: rect.top, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current) return;
    const dx = event.clientX - current.startX;
    const dy = event.clientY - current.startY;
    if (!current.moved && Math.hypot(dx, dy) < DRAG_SLOP) return;
    current.moved = true;
    setPosition(clampPosition(current.originX + dx, current.originY + dy));
  }

  function onPointerUp(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    drag.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
    if (current && !current.moved) router.push("/pomodoro");
  }

  return (
    <>
      {showPill && (
        <button
          type="button"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              router.push("/pomodoro");
            }
          }}
          aria-label={`${phaseLabel} em andamento, ${clock} restantes. Clique para abrir o cronômetro.`}
          style={position ? { left: position.x, top: position.y } : undefined}
          className={`fixed z-50 flex h-[44px] w-[118px] cursor-grab touch-none select-none items-center gap-2 rounded-full bg-foreground px-3.5 text-background active:cursor-grabbing ${
            position ? "" : "right-4 top-[calc(72px+env(safe-area-inset-top))]"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2 2M9 2h6" />
          </svg>
          <span className="flex flex-col items-start leading-none">
            <span className="text-[10px] font-semibold opacity-70">{phaseLabel}</span>
            <span className="mt-0.5 text-[15px] font-bold tabular-nums">{clock}</span>
          </span>
        </button>
      )}

      {pomodoro.toast && (
        <div
          key={pomodoro.toast.id}
          role="status"
          className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-md rounded-[14px] bg-foreground px-4 py-3 text-[15px] leading-[1.4] text-background shadow-lg md:bottom-8 md:left-[calc(15rem+1rem)] md:right-8 md:mx-0 md:ml-auto"
        >
          {pomodoro.toast.text}
        </div>
      )}
    </>
  );
}
