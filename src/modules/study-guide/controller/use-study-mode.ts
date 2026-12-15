"use client";

import { useEffect, useState } from "react";
import { fetchStudyMode, saveStudyMode } from "@/src/modules/study-guide/model/study-guide-api";
import type { StudyMode } from "@/src/modules/study-guide/model/study-guide-types";

// One `GET /users/study-mode` per signed-in account per page load, shared by
// Questões and the subject page; a saved choice replaces it.
type CacheEntry = { uid: string; promise: Promise<StudyMode | null> };
let cached: CacheEntry | null = null;

function studyModeFor(uid: string): Promise<StudyMode | null> {
  if (cached?.uid !== uid) {
    const entry: CacheEntry = {
      uid,
      promise: fetchStudyMode().catch(() => {
        // A failed read is not kept: the next mount asks again. Reads as "not chosen".
        if (cached === entry) cached = null;
        return null;
      }),
    };
    cached = entry;
  }
  return cached.promise;
}

/**
 * The study mode chosen in Questões (`undefined` while loading). `choose`
 * shows the new mode at once and saves it; a failed save goes back.
 */
export function useStudyMode(uid: string | null) {
  const [loaded, setLoaded] = useState<{ uid: string; mode: StudyMode | null } | null>(null);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    studyModeFor(uid).then((mode) => {
      if (!cancelled) setLoaded({ uid, mode });
    });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const mode = uid && loaded?.uid === uid ? loaded.mode : undefined;

  async function choose(next: StudyMode) {
    if (!uid || next === mode) return;
    const previous = mode ?? null;
    setSaveError(false);
    setLoaded({ uid, mode: next });
    try {
      const saved = await saveStudyMode(next);
      cached = { uid, promise: Promise.resolve(saved) };
      setLoaded({ uid, mode: saved });
    } catch {
      setSaveError(true);
      setLoaded({ uid, mode: previous });
    }
  }

  return { mode, saveError, choose };
}
