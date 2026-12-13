"use client";

import { useState } from "react";
import { setCachedIncludeVestibulares } from "@/src/modules/exam/controller/use-study-exam";
import { saveIncludeVestibulares } from "@/src/modules/exam/model/exam-api";
import type { StudyExamCheck } from "@/src/modules/exam/model/exam-types";

/**
 * "Incluir vestibulares" (app's IncludeVestibularesSwitch): an optimistic
 * toggle over the cached `GET /users/exam`, reverted when the save fails.
 */
export function useIncludeVestibulares(uid: string | null, check: StudyExamCheck | null) {
  // The student's latest choice, until the cached check catches up with it.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const enabled = chosen ?? check?.includeVestibulares ?? false;

  /** Resolves true once the server stored the new value. */
  async function toggle(): Promise<boolean> {
    if (!uid || saving) return false;
    const previous = enabled;
    setChosen(!previous);
    setSaving(true);
    setError("");
    try {
      const saved = await saveIncludeVestibulares(!previous);
      setChosen(saved);
      setCachedIncludeVestibulares(uid, saved);
      return true;
    } catch {
      setChosen(previous);
      setError("Não foi possível salvar. Tente de novo.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  return { enabled, saving, error, toggle };
}
