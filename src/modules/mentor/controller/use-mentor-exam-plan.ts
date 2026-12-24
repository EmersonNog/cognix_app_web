"use client";

import { useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { useMentorResource } from "@/src/modules/mentor/controller/use-mentor-resource";
import { fetchMentorExamPlan, saveMentorWeeklyGoal } from "@/src/modules/mentor/model/mentor-api";

/**
 * `/mentor/exam-plan`, for the Mentoria's "Até a prova", and its one edit:
 * the suggested weekly goal. Saving it answers with the updated plan, and
 * `onGoalSaved` lets the screen refresh what else depends on the goal.
 */
export function useMentorExamPlan(onGoalSaved: () => void) {
  const plan = useMentorResource(fetchMentorExamPlan);
  const [saving, setSaving] = useState(false);
  const [savedGoal, setSavedGoal] = useState<number | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  return {
    data: plan.data,
    loading: plan.loading,
    reload: plan.reload,
    saving,
    /** The weekly goal just saved here, for the confirmation; null until then. */
    savedGoal,
    saveError,
    async applyGoal(weeklyQuestions: number) {
      if (saving) return;
      setSaving(true);
      setSaveError(null);
      try {
        plan.replace(await saveMentorWeeklyGoal(weeklyQuestions));
        setSavedGoal(weeklyQuestions);
        onGoalSaved();
      } catch (err) {
        setSaveError(
          err instanceof ApiError && err.userMessage ? err.userMessage : "Não deu para mudar a meta agora. Tente de novo.",
        );
      } finally {
        setSaving(false);
      }
    },
  };
}
