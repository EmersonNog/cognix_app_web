"use client";

/**
 * Tutor, voice and speed, device-wide like the app's VoiceTutorStorage (same
 * keys). Each tutor keeps its own voice. The picked tutor is also a tiny
 * store so the help button and the results comment follow it.
 */
import { useSyncExternalStore } from "react";
import {
  VOICE_TUTOR_SPEEDS,
  VOICE_TUTORS,
  defaultPreferences,
  parseVoiceTutorId,
  type VoiceTutorId,
  type VoiceTutorPreferences,
} from "@/src/modules/voice-tutor/model/voice-tutor-types";

const TUTOR_KEY = "voice_tutor_tutor";
const SPEED_KEY = "voice_tutor_speed";
const INTRO_SEEN_KEY = "voice_tutor_intro_seen";
const voiceKey = (tutor: VoiceTutorId) => `voice_tutor_natural_voice_${tutor}`;

function get(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function set(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Without storage the choice lasts until the page closes.
  }
}

/** Saved preferences for [tutor], or for the saved tutor. */
export function readPreferences(tutor?: VoiceTutorId): VoiceTutorPreferences {
  const picked = tutor ?? parseVoiceTutorId(get(TUTOR_KEY));
  const savedVoice = get(voiceKey(picked));
  const speed = Number.parseFloat(get(SPEED_KEY) ?? "");
  const base = defaultPreferences(picked);
  return {
    tutor: picked,
    voice: VOICE_TUTORS[picked].naturalVoices.some((voice) => voice.id === savedVoice) ? (savedVoice as string) : base.voice,
    speed: (VOICE_TUTOR_SPEEDS as readonly number[]).includes(speed) ? speed : 1,
  };
}

const listeners = new Set<() => void>();
let currentTutor: VoiceTutorId | null = null;

function snapshot(): VoiceTutorId {
  currentTutor ??= parseVoiceTutorId(get(TUTOR_KEY));
  return currentTutor;
}

export function savePreferences(preferences: VoiceTutorPreferences) {
  set(TUTOR_KEY, preferences.tutor);
  set(voiceKey(preferences.tutor), preferences.voice);
  set(SPEED_KEY, String(preferences.speed));
  if (currentTutor !== preferences.tutor) {
    currentTutor = preferences.tutor;
    for (const listener of listeners) listener();
  }
}

/** The tutor picked on this device. */
export function useCurrentTutor(): VoiceTutorId {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    snapshot,
    () => "nix",
  );
}

export function introSeen(): boolean {
  return get(INTRO_SEEN_KEY) === "true";
}

export function markIntroSeen() {
  set(INTRO_SEEN_KEY, "true");
}
