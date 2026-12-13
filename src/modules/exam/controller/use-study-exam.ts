"use client";

import { useEffect, useState } from "react";
import { fetchStudyExam } from "@/src/modules/exam/model/exam-api";
import type { StudyExam, StudyExamCheck } from "@/src/modules/exam/model/exam-types";

// One `GET /users/exam` per signed-in account per page load: the AppShell
// gate, the first-access guard, Perfil and /prova share it. Saving an exam
// updates it (setCachedStudyExam) so the gate never sends the student back.
type CacheEntry = { uid: string; promise: Promise<StudyExamCheck> };
let cached: CacheEntry | null = null;

function studyExamFor(uid: string): Promise<StudyExamCheck> {
  if (cached?.uid !== uid) {
    const entry: CacheEntry = {
      uid,
      promise: fetchStudyExam().then(
        (exam): StudyExamCheck => ({ exam, failed: false }),
        (): StudyExamCheck => {
          // A failed check is not kept: the next mount asks again.
          if (cached === entry) cached = null;
          return { exam: null, failed: true };
        },
      ),
    };
    cached = entry;
  }
  return cached.promise;
}

/** Called after the server saved `exam` for `uid` (first access or exam change). */
export function setCachedStudyExam(uid: string, exam: StudyExam) {
  cached = { uid, promise: Promise.resolve({ exam, failed: false }) };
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
