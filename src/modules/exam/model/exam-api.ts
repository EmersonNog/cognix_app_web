import { api } from "@/src/lib/api-client";
import { MAX_PRIORITY_DISCIPLINES } from "@/src/modules/study-plan/model/study-plan-api";
import type { StudyPlanInput } from "@/src/modules/study-plan/model/study-plan-types";
import { parseStudyExam, type SavedStudyExam, type StudyExam } from "@/src/modules/exam/model/exam-types";

/** The exam saved for the signed-in user (null if they never chose one) and the vestibulares switch. */
export async function fetchStudyExam(): Promise<SavedStudyExam> {
  const res = await api.get<{ exam?: unknown; include_vestibulares?: unknown }>("/users/exam");
  return { exam: parseStudyExam(res.exam), includeVestibulares: res.include_vestibulares === true };
}

export async function saveStudyExam(exam: StudyExam): Promise<void> {
  await api.put("/users/exam", { exam });
}

/** ENEM only: adds (or removes) the vestibular questions in Questões. Resolves to the saved value. */
export async function saveIncludeVestibulares(enabled: boolean): Promise<boolean> {
  const res = await api.put<{ include_vestibulares?: unknown }>("/users/exam/include-vestibulares", { enabled });
  return res.include_vestibulares === true;
}

/** What the student can prioritise in the study plan of `exam`: the ENEM areas or the exam's subjects. */
export async function fetchExamPriorityOptions(exam: StudyExam): Promise<string[]> {
  const res = await api.get<{ options?: unknown }>(`/users/exam/${exam}/priority-options`);
  return Array.isArray(res.options)
    ? res.options.map((o) => String(o ?? "").trim()).filter((o) => o.length > 0)
    : [];
}

/** First access: saves the exam and the study plan in one request. */
export async function saveFirstAccess(exam: StudyExam, plan: StudyPlanInput): Promise<void> {
  await api.put("/users/onboarding", {
    exam,
    study_plan: {
      study_days_per_week: plan.studyDaysPerWeek,
      minutes_per_day: plan.minutesPerDay,
      preferred_period: plan.preferredPeriod,
      weekly_questions_goal: plan.weeklyQuestionsGoal,
      focus_mode: plan.focusMode,
      priority_disciplines: plan.priorityDisciplines.slice(0, MAX_PRIORITY_DISCIPLINES),
    },
  });
}
