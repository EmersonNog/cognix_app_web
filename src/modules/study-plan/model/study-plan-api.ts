import { api } from "@/src/lib/api-client";
import type {
  StudyPlanData,
  StudyPlanInput,
  StudyPlanPriorityOptions,
} from "@/src/modules/study-plan/model/study-plan-types";

/** Same cap as the API (services/study_plan/constants.py MAX_PRIORITY_DISCIPLINES). */
export const MAX_PRIORITY_DISCIPLINES = 4;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalize(raw: Record<string, any>): StudyPlanData {
  return {
    configured:                  Boolean(raw.configured),
    studyDaysPerWeek:            Number(raw.study_days_per_week            ?? raw.studyDaysPerWeek            ?? 5),
    minutesPerDay:               Number(raw.minutes_per_day                ?? raw.minutesPerDay               ?? 60),
    weeklyQuestionsGoal:         Number(raw.weekly_questions_goal          ?? raw.weeklyQuestionsGoal         ?? 80),
    focusMode:                   String(raw.focus_mode                     ?? raw.focusMode                   ?? "constancia"),
    preferredPeriod:             String(raw.preferred_period               ?? raw.preferredPeriod             ?? "flexivel"),
    priorityDisciplines:         Array.isArray(raw.priority_disciplines ?? raw.priorityDisciplines) ? (raw.priority_disciplines ?? raw.priorityDisciplines) : [],
    weekStart:                   raw.week_start     ?? raw.weekStart,
    weekEnd:                     raw.week_end       ?? raw.weekEnd,
    activeDaysThisWeek:          Number(raw.active_days_this_week          ?? raw.activeDaysThisWeek          ?? 0),
    completedMinutesThisWeek:    Number(raw.completed_minutes_this_week    ?? raw.completedMinutesThisWeek    ?? 0),
    answeredQuestionsThisWeek:   Number(raw.answered_questions_this_week   ?? raw.answeredQuestionsThisWeek   ?? 0),
    activeDaysGoal:              Number(raw.active_days_goal               ?? raw.activeDaysGoal              ?? 0),
    activeDaysPercent:           Number(raw.active_days_percent            ?? raw.activeDaysPercent           ?? 0),
    weeklyMinutesTarget:         Number(raw.weekly_minutes_target          ?? raw.weeklyMinutesTarget         ?? 0),
    minutesPercent:              Number(raw.minutes_percent                ?? raw.minutesPercent              ?? 0),
    questionsPercent:            Number(raw.questions_percent              ?? raw.questionsPercent            ?? 0),
    weeklyCompletionPercent:     Number(raw.weekly_completion_percent      ?? raw.weeklyCompletionPercent     ?? 0),
    updatedAt:                   raw.updated_at ?? raw.updatedAt,
  };
}

export function fetchStudyPlan(): Promise<StudyPlanData> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return api.get<Record<string, any>>("/study-plan").then(normalize);
}

function toBody(input: StudyPlanInput) {
  return {
    study_days_per_week: input.studyDaysPerWeek,
    minutes_per_day: input.minutesPerDay,
    weekly_questions_goal: input.weeklyQuestionsGoal,
    focus_mode: input.focusMode,
    preferred_period: input.preferredPeriod,
    priority_disciplines: input.priorityDisciplines.slice(0, MAX_PRIORITY_DISCIPLINES),
  };
}

export function saveStudyPlan(input: StudyPlanInput): Promise<StudyPlanData> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return api.post<Record<string, any>>("/study-plan", toBody(input)).then(normalize);
}

/** Weekly progress the draft would give, without saving it (the summary updates as the student edits). */
export function previewStudyPlan(input: StudyPlanInput): Promise<StudyPlanData> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return api.post<Record<string, any>>("/study-plan/preview", toBody(input)).then(normalize);
}

/** The user's exam and what it lets them prioritise; null while no exam is chosen. */
export async function fetchPriorityOptions(): Promise<StudyPlanPriorityOptions | null> {
  const { exam } = await api.get<{ exam: string | null }>("/users/exam");
  const slug = String(exam ?? "").trim();
  if (!slug) return null;
  const res = await api.get<{ options?: unknown }>(
    `/users/exam/${encodeURIComponent(slug)}/priority-options`,
  );
  const options = Array.isArray(res.options)
    ? res.options.map((o) => String(o ?? "").trim()).filter((o) => o.length > 0)
    : [];
  return { exam: slug, options };
}
