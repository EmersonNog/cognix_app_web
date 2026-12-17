"use client";

import { useSyncExternalStore } from "react";

export type MultiplayerToastType = "info" | "success" | "error";

export interface MultiplayerToast {
  id: number;
  text: string;
  type: MultiplayerToastType;
}

/** The app's CognixMessage stays 3 s. */
const TOAST_MS = 3_000;

let toast: MultiplayerToast | null = null;
let toastTimer: number | undefined;
const listeners = new Set<() => void>();

function setToast(next: MultiplayerToast | null) {
  toast = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Multiplayer message (showCognixMessage). Kept in a module store and shown by the app
 * shell, so "O criador encerrou a sala." is still on screen after the redirect home.
 */
export function showMultiplayerToast(text: string, type: MultiplayerToastType = "info") {
  window.clearTimeout(toastTimer);
  setToast({ id: Date.now(), text, type });
  toastTimer = window.setTimeout(() => setToast(null), TOAST_MS);
}

export function useMultiplayerToast(): MultiplayerToast | null {
  return useSyncExternalStore(subscribe, () => toast, () => null);
}
