/** Web twin of the app's Pomodoro models and runtime (`lib/pages/training/pomodoro/{models,data}`). */
import { isJsonObject } from "@/src/lib/json";

export type PomodoroPhase = "focus" | "pause";

export const POMODORO_DEFAULT_FOCUS_SECONDS = 30 * 60;
export const POMODORO_DEFAULT_PAUSE_SECONDS = 5 * 60;
export const POMODORO_MAX_FOCUS_SECONDS = 90 * 60;
export const POMODORO_MAX_PAUSE_SECONDS = 60 * 60;

export const POMODORO_PHASE_LABEL: Record<PomodoroPhase, string> = { focus: "Foco", pause: "Pausa" };

export const POMODORO_PHASE_DESCRIPTION: Record<PomodoroPhase, string> = {
  focus: "Hora de concentrar e levar uma tarefa até o fim.",
  pause: "Respire, se alongue e volte com a mente fresca.",
};

export interface PomodoroSettings {
  focusSeconds: number;
  pauseSeconds: number;
}

export interface PomodoroSnapshot {
  settings: PomodoroSettings;
  phase: PomodoroPhase;
  /** Seconds left while paused; while running the truth is `phaseEndsAtEpochMs`. */
  remainingSeconds: number;
  completedFocusSessions: number;
  isRunning: boolean;
  phaseEndsAtEpochMs: number | null;
}

export function initialPomodoroSnapshot(): PomodoroSnapshot {
  return {
    settings: { focusSeconds: POMODORO_DEFAULT_FOCUS_SECONDS, pauseSeconds: POMODORO_DEFAULT_PAUSE_SECONDS },
    phase: "focus",
    remainingSeconds: POMODORO_DEFAULT_FOCUS_SECONDS,
    completedFocusSessions: 0,
    isRunning: false,
    phaseEndsAtEpochMs: null,
  };
}

export function secondsForPhase(settings: PomodoroSettings, phase: PomodoroPhase): number {
  return phase === "focus" ? settings.focusSeconds : settings.pauseSeconds;
}

export function maxSecondsForPhase(phase: PomodoroPhase): number {
  return phase === "focus" ? POMODORO_MAX_FOCUS_SECONDS : POMODORO_MAX_PAUSE_SECONDS;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function formatPomodoroClock(totalSeconds: number): string {
  const safe = clamp(Math.floor(totalSeconds), 0, 5999);
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

export function remainingFromEndAt(phaseEndsAtEpochMs: number, nowMs: number = Date.now()): number {
  return Math.max(0, Math.ceil((phaseEndsAtEpochMs - nowMs) / 1000));
}

/** Seconds left right now: from the end time while running, the stored value while paused. */
export function currentRemainingSeconds(snapshot: PomodoroSnapshot, nowMs: number = Date.now()): number {
  if (!snapshot.isRunning || snapshot.phaseEndsAtEpochMs === null) return snapshot.remainingSeconds;
  return remainingFromEndAt(snapshot.phaseEndsAtEpochMs, nowMs);
}

/** Focus → pause (counting the finished focus), pause → focus. */
export function nextPomodoroPhase(phase: PomodoroPhase, completedFocusSessions: number): [PomodoroPhase, number] {
  return phase === "focus" ? ["pause", completedFocusSessions + 1] : ["focus", completedFocusSessions];
}

/**
 * Brings a stored snapshot to "now", like `resolveTrainingPomodoroSnapshot`: a
 * running timer whose phase already ended moves through as many phases as the
 * elapsed time covers and keeps running.
 */
export function resolvePomodoroSnapshot(snapshot: PomodoroSnapshot | null, nowMs: number = Date.now()): PomodoroSnapshot {
  const resolved = snapshot ?? initialPomodoroSnapshot();
  const { settings } = resolved;

  if (!resolved.isRunning || resolved.phaseEndsAtEpochMs === null) {
    return {
      ...resolved,
      remainingSeconds: clamp(resolved.remainingSeconds, 1, secondsForPhase(settings, resolved.phase)),
      isRunning: false,
      phaseEndsAtEpochMs: null,
    };
  }

  let overflowSeconds = Math.floor((nowMs - resolved.phaseEndsAtEpochMs) / 1000);
  if (overflowSeconds < 0) {
    return { ...resolved, remainingSeconds: remainingFromEndAt(resolved.phaseEndsAtEpochMs, nowMs) };
  }

  let phase = resolved.phase;
  let completed = resolved.completedFocusSessions;
  for (;;) {
    [phase, completed] = nextPomodoroPhase(phase, completed);
    const duration = secondsForPhase(settings, phase);
    if (overflowSeconds < duration) {
      const remainingSeconds = duration - overflowSeconds;
      return {
        settings,
        phase,
        remainingSeconds,
        completedFocusSessions: completed,
        isRunning: true,
        phaseEndsAtEpochMs: nowMs + remainingSeconds * 1000,
      };
    }
    overflowSeconds -= duration;
  }
}

function intOr(raw: unknown, fallback: number): number {
  const parsed = typeof raw === "number" ? raw : Number.parseInt(String(raw), 10);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
}

/** Stored snapshot (same fields as the app's `toJson`), clamped; null when unreadable. */
export function parsePomodoroSnapshot(raw: unknown): PomodoroSnapshot | null {
  if (!isJsonObject(raw)) return null;
  const phase: PomodoroPhase = raw.phase === "pause" ? "pause" : "focus";
  const rawSettings = isJsonObject(raw.settings) ? raw.settings : {};
  const settings: PomodoroSettings = {
    focusSeconds: clamp(intOr(rawSettings.focusSeconds, POMODORO_DEFAULT_FOCUS_SECONDS), 1, POMODORO_MAX_FOCUS_SECONDS),
    pauseSeconds: clamp(intOr(rawSettings.pauseSeconds, POMODORO_DEFAULT_PAUSE_SECONDS), 1, POMODORO_MAX_PAUSE_SECONDS),
  };
  const phaseSeconds = secondsForPhase(settings, phase);
  const endsAt = intOr(raw.phaseEndsAtEpochMs, 0);
  return {
    settings,
    phase,
    remainingSeconds: clamp(intOr(raw.remainingSeconds, phaseSeconds), 1, phaseSeconds),
    completedFocusSessions: Math.max(0, intOr(raw.completedFocusSessions, 0)),
    isRunning: raw.isRunning === true,
    phaseEndsAtEpochMs: endsAt > 0 ? endsAt : null,
  };
}

export type PomodoroAmbientTrack = "lofi" | "rain" | "jazz" | "forest" | "cafe" | "piano";

export const POMODORO_AMBIENT_TRACKS: readonly { id: PomodoroAmbientTrack; title: string; src: string }[] = [
  { id: "lofi", title: "Lofi", src: "/audio/pomodoro/lofi.mp3" },
  { id: "rain", title: "Chuva", src: "/audio/pomodoro/rain.mp3" },
  { id: "jazz", title: "Jazz", src: "/audio/pomodoro/jazz.mp3" },
  { id: "forest", title: "Floresta", src: "/audio/pomodoro/forest.mp3" },
  { id: "cafe", title: "Café", src: "/audio/pomodoro/cafe.mp3" },
  { id: "piano", title: "Piano", src: "/audio/pomodoro/piano.mp3" },
];

export const POMODORO_DEFAULT_AMBIENT_VOLUME = 0.5;
