"use client";

/**
 * One Pomodoro for the whole web app, like the app's screen state plus
 * `TrainingPomodoroOverlayController`: the timer keeps running (and changes
 * phase, with sound) while the student browses other pages, and the floating
 * pill shows it. The snapshot is saved per user in sessionStorage: it survives
 * reloads of the tab and ends with the tab, as the app's ends with the process.
 */
import { useSyncExternalStore } from "react";
import {
  POMODORO_AMBIENT_TRACKS,
  POMODORO_DEFAULT_AMBIENT_VOLUME,
  POMODORO_PHASE_LABEL,
  clamp,
  currentRemainingSeconds,
  initialPomodoroSnapshot,
  maxSecondsForPhase,
  parsePomodoroSnapshot,
  resolvePomodoroSnapshot,
  secondsForPhase,
  type PomodoroAmbientTrack,
  type PomodoroPhase,
  type PomodoroSnapshot,
} from "@/src/modules/pomodoro/model/pomodoro-types";

export type PomodoroToastType = "info" | "success" | "error";

export interface PomodoroState {
  hydrated: boolean;
  snapshot: PomodoroSnapshot;
  /** Seconds shown on the clock, refreshed every tick. */
  remainingSeconds: number;
  ambientTrack: PomodoroAmbientTrack;
  ambientPlaying: boolean;
  ambientVolume: number;
  toast: { id: number; text: string; type: PomodoroToastType } | null;
}

const STORAGE_KEY = "training.pomodoro.snapshot";
const TOAST_MS = 3500;
const FOCUS_DONE_TONE = "/audio/pomodoro/pomodoro_focus_complete.wav";
const PAUSE_DONE_TONE = "/audio/pomodoro/pomodoro_pause_complete.wav";
/** Two 700 ms pulses 220 ms apart, as in the app. */
const VIBRATION_PATTERN = [700, 220, 700];

const initialSnapshot = initialPomodoroSnapshot();
const initialState: PomodoroState = {
  hydrated: false,
  snapshot: initialSnapshot,
  remainingSeconds: initialSnapshot.remainingSeconds,
  ambientTrack: "lofi",
  ambientPlaying: false,
  ambientVolume: POMODORO_DEFAULT_AMBIENT_VOLUME,
  toast: null,
};

let state: PomodoroState = initialState;
let uid: string | null = null;
let ticker: number | undefined;
let toastTimer: number | undefined;
let ambientAudio: HTMLAudioElement | null = null;
let ambientPausedTrack: PomodoroAmbientTrack | null = null;
let toneAudio: HTMLAudioElement | null = null;
const listeners = new Set<() => void>();

function setState(patch: Partial<PomodoroState>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePomodoro(): PomodoroState {
  return useSyncExternalStore(subscribe, () => state, () => initialState);
}

/* ─── Persistence ─── */

function storageKey(): string | null {
  return uid ? `${STORAGE_KEY}:${uid}` : null;
}

function readSnapshot(): PomodoroSnapshot | null {
  const key = storageKey();
  if (!key) return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = parsePomodoroSnapshot(JSON.parse(raw));
    if (!parsed) window.sessionStorage.removeItem(key);
    return parsed;
  } catch {
    window.sessionStorage.removeItem(key);
    return null;
  }
}

function writeSnapshot(snapshot: PomodoroSnapshot) {
  const key = storageKey();
  if (!key) return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(snapshot));
  } catch {
    // Storage full or blocked: the timer still runs in memory.
  }
}

function commit(snapshot: PomodoroSnapshot) {
  setState({ snapshot, remainingSeconds: currentRemainingSeconds(snapshot) });
  writeSnapshot(snapshot);
  syncTicker();
}

/* ─── Ticker ─── */

function syncTicker() {
  if (!state.snapshot.isRunning) {
    window.clearInterval(ticker);
    ticker = undefined;
    return;
  }
  ticker ??= window.setInterval(tick, 1000);
}

function tick() {
  const previous = state.snapshot;
  if (!previous.isRunning) {
    syncTicker();
    return;
  }
  const resolved = resolvePomodoroSnapshot(previous);
  if (resolved.phase !== previous.phase) {
    commit(resolved);
    announcePhaseEnd(previous.phase, resolved.phase);
    return;
  }
  setState({ snapshot: resolved, remainingSeconds: currentRemainingSeconds(resolved) });
}

function onVisibilityChange() {
  // Hidden tabs throttle timers; catch up as soon as the student comes back.
  if (document.visibilityState === "visible" && state.snapshot.isRunning) tick();
}

/** Loads the signed-in user's timer (null on sign-out). Called by the app shell. */
export function hydratePomodoro(nextUid: string | null) {
  if (typeof window === "undefined" || nextUid === uid) return;
  uid = nextUid;
  window.clearInterval(ticker);
  ticker = undefined;
  if (!nextUid) {
    pauseAmbient();
    setState({ ...initialState, ambientTrack: state.ambientTrack, ambientVolume: state.ambientVolume });
    document.removeEventListener("visibilitychange", onVisibilityChange);
    return;
  }
  const stored = readSnapshot();
  const resolved = resolvePomodoroSnapshot(stored);
  setState({ hydrated: true, snapshot: resolved, remainingSeconds: currentRemainingSeconds(resolved) });
  if (stored && JSON.stringify(stored) !== JSON.stringify(resolved)) writeSnapshot(resolved);
  document.addEventListener("visibilitychange", onVisibilityChange);
  syncTicker();
}

/* ─── Messages and completion feedback ─── */

export function showPomodoroToast(text: string, type: PomodoroToastType = "info") {
  window.clearTimeout(toastTimer);
  setState({ toast: { id: Date.now(), text, type } });
  toastTimer = window.setTimeout(() => setState({ toast: null }), TOAST_MS);
}

function announcePhaseEnd(finished: PomodoroPhase, next: PomodoroPhase) {
  if (finished === "focus") {
    showPomodoroToast(`Sessão de foco concluída. Hora da ${POMODORO_PHASE_LABEL[next].toLowerCase()}.`, "success");
    playTone(FOCUS_DONE_TONE);
  } else {
    showPomodoroToast("Pausa concluída. Vamos voltar ao foco.");
    playTone(PAUSE_DONE_TONE);
  }
  navigator.vibrate?.(VIBRATION_PATTERN);
}

function playTone(src: string) {
  toneAudio ??= new Audio();
  toneAudio.pause();
  toneAudio.src = src;
  toneAudio.volume = 1;
  toneAudio.play().catch(() => undefined);
}

/* ─── Timer actions (same rules as the app's screen) ─── */

export function togglePomodoro() {
  if (state.snapshot.isRunning) pausePomodoro();
  else startPomodoro();
}

function startPomodoro() {
  const { snapshot } = state;
  const remainingSeconds =
    snapshot.remainingSeconds <= 0 ? secondsForPhase(snapshot.settings, snapshot.phase) : snapshot.remainingSeconds;
  commit({ ...snapshot, remainingSeconds, isRunning: true, phaseEndsAtEpochMs: Date.now() + remainingSeconds * 1000 });
}

function pausePomodoro() {
  const { snapshot } = state;
  commit({
    ...snapshot,
    remainingSeconds: clamp(currentRemainingSeconds(snapshot), 1, secondsForPhase(snapshot.settings, snapshot.phase)),
    isRunning: false,
    phaseEndsAtEpochMs: null,
  });
}

export function resetPomodoroPhase() {
  const { snapshot } = state;
  commit({
    ...snapshot,
    remainingSeconds: secondsForPhase(snapshot.settings, snapshot.phase),
    isRunning: false,
    phaseEndsAtEpochMs: null,
  });
}

export function selectPomodoroPhase(phase: PomodoroPhase) {
  const { snapshot } = state;
  if (snapshot.isRunning) {
    showPomodoroToast("Pause o timer para trocar a fase.");
    return;
  }
  if (snapshot.phase === phase) return;
  commit({
    ...snapshot,
    phase,
    remainingSeconds: secondsForPhase(snapshot.settings, phase),
    isRunning: false,
    phaseEndsAtEpochMs: null,
  });
}

/** New duration of the current phase; false when it was refused. */
export function setPomodoroPhaseDuration(totalSeconds: number): boolean {
  const { snapshot } = state;
  if (snapshot.isRunning) {
    showPomodoroToast("Pause o timer para ajustar as durações.");
    return false;
  }
  const seconds = clamp(totalSeconds, 1, maxSecondsForPhase(snapshot.phase));
  const settings =
    snapshot.phase === "focus" ? { ...snapshot.settings, focusSeconds: seconds } : { ...snapshot.settings, pauseSeconds: seconds };
  commit({ ...snapshot, settings, remainingSeconds: seconds });
  return true;
}

/* ─── Ambient sound ─── */

function trackSrc(track: PomodoroAmbientTrack): string {
  return POMODORO_AMBIENT_TRACKS.find((item) => item.id === track)?.src ?? POMODORO_AMBIENT_TRACKS[0].src;
}

async function playAmbient(track: PomodoroAmbientTrack, previousTrack: PomodoroAmbientTrack) {
  ambientAudio ??= Object.assign(new Audio(), { loop: true });
  ambientAudio.volume = state.ambientVolume;
  const resuming = ambientPausedTrack === track;
  try {
    if (!resuming) {
      ambientAudio.pause();
      ambientAudio.src = trackSrc(track);
    }
    await ambientAudio.play();
    ambientPausedTrack = null;
    setState({ ambientPlaying: true });
  } catch {
    ambientPausedTrack = null;
    setState({ ambientTrack: previousTrack, ambientPlaying: false });
    showPomodoroToast("Não foi possível tocar o áudio agora.", "error");
  }
}

function pauseAmbient() {
  if (!ambientAudio || !state.ambientPlaying) return;
  ambientAudio.pause();
  ambientPausedTrack = state.ambientTrack;
  setState({ ambientPlaying: false });
}

export function selectAmbientTrack(track: PomodoroAmbientTrack) {
  const previous = state.ambientTrack;
  if (previous === track) return;
  setState({ ambientTrack: track });
  if (state.ambientPlaying) void playAmbient(track, previous);
}

export function toggleAmbient() {
  if (state.ambientPlaying) pauseAmbient();
  else void playAmbient(state.ambientTrack, state.ambientTrack);
}

export function setAmbientVolume(value: number) {
  const volume = clamp(value, 0, 1);
  if (volume === state.ambientVolume) return;
  setState({ ambientVolume: volume });
  if (ambientAudio) ambientAudio.volume = volume;
}
