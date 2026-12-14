import { api } from "@/src/lib/api-client";
import type {
  AnalyticsData,
  AnalyticsDifficultyStat,
  AnalyticsGranularity,
  AnalyticsMonth,
  AnalyticsPeriod,
} from "@/src/modules/performance/model/analytics-types";

/** `GET /users/analytics?period=7|30|all[&month=YYYY-MM]`, as the app's fetchAnalytics. */
export async function fetchAnalytics(period: AnalyticsPeriod, month: AnalyticsMonth | null): Promise<AnalyticsData> {
  const query = new URLSearchParams({ period });
  if (month) query.set("month", formatAnalyticsMonth(month));
  const payload = await api.get<unknown>(`/users/analytics?${query.toString()}`);
  return parseAnalyticsData(payload);
}

/** `YYYY-MM` for the `month` query. */
export function formatAnalyticsMonth({ year, month }: AnalyticsMonth): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

const DIFFICULTY_LEVELS = ["facil", "medio", "dificil"];

type JsonRecord = Record<string, unknown>;

function isRecord(raw: unknown): raw is JsonRecord {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw);
}

function record(raw: unknown): JsonRecord {
  return isRecord(raw) ? raw : {};
}

function records(raw: unknown): JsonRecord[] {
  return Array.isArray(raw) ? raw.filter(isRecord) : [];
}

function text(raw: unknown): string {
  return raw == null ? "" : String(raw).trim();
}

function optionalNumber(raw: unknown): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function optionalInt(raw: unknown): number | null {
  const value = optionalNumber(raw);
  return value == null ? null : Math.round(value);
}

function int(raw: unknown): number {
  return optionalInt(raw) ?? 0;
}

/** Calendar day `YYYY-MM-DD` as a local date (no time zone shift). */
function parseDate(raw: unknown): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text(raw));
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function parseMonth(raw: unknown): AnalyticsMonth | null {
  const match = /^(\d{4})-(\d{2})/.exec(text(raw));
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]) };
}

function parsePeriod(raw: unknown): AnalyticsPeriod {
  const value = text(raw);
  return value === "30" || value === "all" ? value : "7";
}

function parseGranularity(raw: unknown): AnalyticsGranularity {
  const value = text(raw);
  return value === "week" || value === "month" || value === "quarter" ? value : "day";
}

export function parseAnalyticsData(payload: unknown): AnalyticsData {
  const root = record(payload);
  const now = new Date();
  const summary = record(root.summary);
  const goal = record(root.daily_goal);
  const autonomy = record(root.autonomy);
  const calendar = record(root.calendar);
  const trend = record(root.trend);

  const difficultyByLevel = new Map<string, AnalyticsDifficultyStat>();
  for (const item of records(root.by_difficulty)) {
    const level = text(item.level);
    difficultyByLevel.set(level, {
      level,
      answered: int(item.answered),
      correct: int(item.correct),
      accuracyPercent: optionalNumber(item.accuracy_percent),
    });
  }

  return {
    period: parsePeriod(root.period),
    summary: {
      answered: int(summary.answered),
      correct: int(summary.correct),
      wrong: int(summary.wrong),
      accuracyPercent: optionalNumber(summary.accuracy_percent),
      answeredDelta: optionalInt(summary.answered_delta),
      accuracyDeltaPoints: optionalNumber(summary.accuracy_delta_points),
      studySeconds: int(summary.study_seconds),
      avgSecondsPerQuestion: optionalInt(summary.avg_seconds_per_question),
      streakDays: int(summary.streak_days),
      reviewCount: int(summary.review_count),
    },
    dailyGoal: { target: int(goal.target), doneToday: int(goal.done_today) },
    trend: {
      granularity: parseGranularity(trend.granularity),
      points: records(trend.points).flatMap((item) => {
        const start = parseDate(item.start);
        if (!start) return [];
        return [
          {
            start,
            answered: int(item.answered),
            correct: int(item.correct),
            accuracyPercent: optionalNumber(item.accuracy_percent),
            tracked: int(item.tracked),
            noHelpPercent: optionalNumber(item.no_help_percent),
          },
        ];
      }),
    },
    bySubject: records(root.by_subject)
      .filter((item) => text(item.subject) !== "")
      .map((item) => ({
        discipline: text(item.discipline),
        subject: text(item.subject),
        answered: int(item.answered),
        correct: int(item.correct),
        accuracyPercent: optionalNumber(item.accuracy_percent) ?? 0,
      })),
    // Always the three levels, in order, even when the API omits one.
    byDifficulty: DIFFICULTY_LEVELS.map(
      (level) => difficultyByLevel.get(level) ?? { level, answered: 0, correct: 0, accuracyPercent: null },
    ),
    autonomy: {
      tracked: int(autonomy.tracked),
      noHelp: int(autonomy.no_help),
      hint: int(autonomy.hint),
      tutor: int(autonomy.tutor),
    },
    weakSkills: records(root.weak_skills)
      .filter((item) => text(item.skill) !== "" && int(item.errors) > 0)
      .map((item) => ({ skill: text(item.skill), errors: int(item.errors) })),
    calendar: {
      month: parseMonth(calendar.month) ?? { year: now.getFullYear(), month: now.getMonth() + 1 },
      days: records(calendar.days).flatMap((item) => {
        const date = parseDate(item.date);
        return date ? [{ date, answered: int(item.answered) }] : [];
      }),
    },
  };
}
