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
