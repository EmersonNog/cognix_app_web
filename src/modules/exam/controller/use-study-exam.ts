"use client";

import { useEffect, useState } from "react";
import { fetchStudyExam } from "@/src/modules/exam/model/exam-api";
import type { StudyExam, StudyExamCheck } from "@/src/modules/exam/model/exam-types";

// One `GET /users/exam` per signed-in account per page load: the AppShell
// gate, the first-access guard, Perfil, /prova and Questões share it. Saving
// an exam or the vestibulares switch updates it (setCachedStudyExam,
// setCachedIncludeVestibulares) so every later reader sees the saved value.
type CacheEntry = { uid: string; promise: Promise<StudyExamCheck> };
let cached: CacheEntry | null = null;

function studyExamFor(uid: string): Promise<StudyExamCheck> {
  if (cached?.uid !== uid) {
    const entry: CacheEntry = {
      uid,
      promise: fetchStudyExam().then(
        (saved): StudyExamCheck => ({ ...saved, failed: false }),
        (): StudyExamCheck => {
          // A failed check is not kept: the next mount asks again.
          if (cached === entry) cached = null;
          return { exam: null, includeVestibulares: false, failed: true };
        },
      ),
    };
    cached = entry;
  }
  return cached.promise;
}

/**
 * Called after the server saved `exam` for `uid` (first access or exam
 * change). Changing exam turns the vestibulares switch off, as on the server
 * (app's applySavedStudyExam).
 */
export function setCachedStudyExam(uid: string, exam: StudyExam) {
  const previous = cached?.uid === uid ? cached.promise : Promise.resolve(null);
  cached = {
    uid,
    promise: previous.then((check) => ({
      exam,
      includeVestibulares: check?.exam === exam ? check.includeVestibulares : false,
      failed: false,
    })),
  };
}

/** Called after the server saved the vestibulares switch for `uid`. */
export function setCachedIncludeVestibulares(uid: string, includeVestibulares: boolean) {
  if (cached?.uid !== uid) return;
  cached = { uid, promise: cached.promise.then((check) => ({ ...check, includeVestibulares })) };
}

/** `null` while checking (or signed out); then the signed-in student's exam. */
export function useStudyExam(uid: string | null): StudyExamCheck | null {
  const [result, setResult] = useState<{ uid: string; check: StudyExamCheck } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    studyExamFor(uid).then((check) => {
      if (!cancelled) setResult({ uid, check });
    });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  if (!uid) return null;
  return result?.uid === uid ? result.check : null;
}
