"use client";

import { useEffect, useState } from "react";
import { fetchExamGoal, saveExamGoal, saveExamOutcome, type ExamDates } from "@/src/modules/exam/model/exam-api";
import type { ExamGoal, ExamOutcome } from "@/src/modules/exam/model/exam-types";

/**
 * The student's exam date, result date and outcome (`/users/exam-goal`).
 * `goal` is undefined while loading and null when the call failed;
 * `askOutcomeOnLoad` keeps the first answer's `ask_outcome`, so the question
 * stays on screen after it is answered.
 */
export function useExamGoal() {
  const [goal, setGoal] = useState<ExamGoal | null | undefined>(undefined);
  const [askOutcomeOnLoad, setAskOutcomeOnLoad] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchExamGoal().then(
      (result) => {
        if (cancelled) return;
        setGoal(result);
        setAskOutcomeOnLoad(result.askOutcome);
      },
      () => {
        if (!cancelled) setGoal(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  async function run(action: () => Promise<ExamGoal>): Promise<boolean> {
    setSaving(true);
    setSaveError(false);
    try {
      setGoal(await action());
      return true;
    } catch {
      setSaveError(true);
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    goal,
    askOutcomeOnLoad,
    saving,
    saveError,
    saveDates: (dates: ExamDates) => run(() => saveExamGoal(dates)),
    reportOutcome: (outcome: ExamOutcome) => run(() => saveExamOutcome(outcome)),
  };
}
