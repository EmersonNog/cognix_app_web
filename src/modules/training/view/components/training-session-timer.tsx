"use client";

import { useEffect, useState } from "react";
import { clockSeconds, type SessionClock } from "@/src/modules/training/model/training-session-state";

/** `MM:SS`, or `HH:MM:SS` from one hour up (app's _formatElapsedForDuration). */
function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return hours > 0 ? `${String(hours).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Whole seconds of `clock`, re-rendered as they change while it runs. */
function useClockSeconds(clock: SessionClock): number {
  const [tick, setTick] = useState<{ clock: SessionClock; seconds: number } | null>(null);

  useEffect(() => {
    if (clock.paused) return;
    const id = window.setInterval(() => {
      const seconds = Math.floor(clockSeconds(clock, Date.now()));
      setTick((previous) =>
        previous?.clock === clock && previous.seconds === seconds ? previous : { clock, seconds },
      );
    }, 250);
    return () => window.clearInterval(id);
  }, [clock]);

  // A new clock (load, pause, resume) starts from its banked seconds.
  return tick?.clock === clock ? tick.seconds : Math.floor(clock.baseSeconds);
}

/** Tappable session timer of the question top bar (training_header.dart _TimerButton): tap pauses / resumes. */
export function SessionTimer({
  clock,
  disabled = false,
  onToggle,
}: {
  clock: SessionClock;
  disabled?: boolean;
  onToggle: () => void;
}) {
  const label = formatClock(useClockSeconds(clock));
  const paused = clock.paused;

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-label={paused ? `Cronômetro pausado em ${label}. Toque para retomar` : `Cronômetro ${label}. Toque para pausar`}
      title={paused ? "Retomar cronômetro" : "Pausar cronômetro"}
      className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-1 transition hover:bg-surface-low disabled:cursor-not-allowed"
    >
      {paused ? (
        <svg className="shrink-0 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
          <polygon points="7 4 20 12 7 20 7 4" />
        </svg>
      ) : (
        <svg className="shrink-0 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <line x1="9" y1="5" x2="9" y2="19" />
          <line x1="15" y1="5" x2="15" y2="19" />
        </svg>
      )}
      <span
        className={`min-w-[42px] text-right text-[15px] font-semibold leading-none tabular-nums ${paused ? "text-muted" : "text-foreground"}`}
        aria-hidden
      >
        {label}
      </span>
    </button>
  );
}
