export interface StudyPlanData {
  configured: boolean;
  studyDaysPerWeek: number;
  minutesPerDay: number;
  weeklyQuestionsGoal: number;
  focusMode: string;
  preferredPeriod: string;
  priorityDisciplines: string[];
  weekStart?: string;
  weekEnd?: string;
  activeDaysThisWeek: number;
  completedMinutesThisWeek: number;
  answeredQuestionsThisWeek: number;
  activeDaysGoal: number;
  activeDaysPercent: number;
  weeklyMinutesTarget: number;
  minutesPercent: number;
  questionsPercent: number;
  weeklyCompletionPercent: number;
  updatedAt?: string;
}

/** The editable part of the plan, as sent to save and preview. */
export interface StudyPlanInput {
  studyDaysPerWeek: number;
  minutesPerDay: number;
  weeklyQuestionsGoal: number;
  focusMode: string;
  preferredPeriod: string;
  priorityDisciplines: string[];
}

/** What the student's exam lets them prioritise (ENEM areas or the exam's subjects). */
export interface StudyPlanPriorityOptions {
  exam: string;
  options: string[];
}
