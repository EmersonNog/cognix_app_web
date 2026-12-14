/** Window the "Análise" tab summarizes; the value is the `period` query. */
export type AnalyticsPeriod = "7" | "30" | "all";

export const ANALYTICS_PERIODS: readonly { value: AnalyticsPeriod; label: string }[] = [
  { value: "7", label: "Últimos 7 dias" },
  { value: "30", label: "Últimos 30 dias" },
  { value: "all", label: "Tudo" },
];

export function analyticsPeriodLabel(period: AnalyticsPeriod): string {
  return ANALYTICS_PERIODS.find((option) => option.value === period)?.label ?? "Últimos 7 dias";
}

/** Calendar month, `month` from 1 to 12. */
export type AnalyticsMonth = { year: number; month: number };

export type AnalyticsSummary = {
  answered: number;
  correct: number;
  wrong: number;
  accuracyPercent: number | null;
  /** Versus the previous period of the same length; null for "Tudo". */
  answeredDelta: number | null;
  accuracyDeltaPoints: number | null;
  studySeconds: number;
  avgSecondsPerQuestion: number | null;
  streakDays: number;
  /** Questions whose latest answer is wrong (not limited to the period). */
  reviewCount: number;
};

export type AnalyticsDailyGoal = { target: number; doneToday: number };

/** How long each trend point covers. */
export type AnalyticsGranularity = "day" | "week" | "month" | "quarter";

/** One point of both evolution charts, for the day/week/month/quarter starting at `start`. */
export type AnalyticsTrendPoint = {
  start: Date;
  answered: number;
  correct: number;
  accuracyPercent: number | null;
  tracked: number;
  noHelpPercent: number | null;
};

/** The selected period split into points, oldest first. */
export type AnalyticsTrend = { granularity: AnalyticsGranularity; points: AnalyticsTrendPoint[] };

export type AnalyticsSubjectStat = {
  discipline: string;
  subject: string;
  answered: number;
  correct: number;
  accuracyPercent: number;
};

/** `level` is `facil`, `medio` or `dificil`. */
export type AnalyticsDifficultyStat = {
  level: string;
  answered: number;
  correct: number;
  accuracyPercent: number | null;
};

/** Answers by help used; only answers given since tracking started count (`tracked`). */
export type AnalyticsAutonomy = { tracked: number; noHelp: number; hint: number; tutor: number };

/** Errors on questions labeled with `skill`. */
export type AnalyticsSkillErrors = { skill: string; errors: number };

export type AnalyticsCalendarDay = { date: Date; answered: number };

export type AnalyticsCalendar = { month: AnalyticsMonth; days: AnalyticsCalendarDay[] };

export type AnalyticsData = {
  period: AnalyticsPeriod;
  summary: AnalyticsSummary;
  dailyGoal: AnalyticsDailyGoal;
  trend: AnalyticsTrend;
  bySubject: AnalyticsSubjectStat[];
  byDifficulty: AnalyticsDifficultyStat[];
  autonomy: AnalyticsAutonomy;
  weakSkills: AnalyticsSkillErrors[];
  calendar: AnalyticsCalendar;
};
