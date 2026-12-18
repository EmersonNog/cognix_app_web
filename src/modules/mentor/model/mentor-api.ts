import { api } from "@/src/lib/api-client";
import { isJsonObject } from "@/src/lib/json";
import { postChatMessages } from "@/src/modules/ai-chat/model/ai-chat-api";
import { parseOabForecast } from "@/src/modules/oab-mock/model/oab-mock-api";
import type { AiChatMessage } from "@/src/modules/ai-chat/model/ai-chat";
import {
  MENTOR_NAME,
  MENTOR_PLAN_REVIEWS,
  type MentorAttentionItem,
  type MentorDay,
  type MentorFrequencyStatus,
  type MentorMood,
  type MentorPlanItem,
  type MentorReport,
  type MentorReportKind,
  type MentorReportPrevious,
  type MentorReportsBlock,
  type MentorReportSummary,
  type MentorReportTopic,
  type MentorReportTotals,
  type MentorToday,
} from "@/src/modules/mentor/model/mentor-types";

/** `GET /mentor/today`: the day's message, goal, plan, frequency, attention points and achievements. */
export async function fetchMentorToday(): Promise<MentorToday> {
  return parseMentorToday(await api.get<unknown>("/mentor/today"));
}

/** `PUT /mentor/checkin`: today's mood; answers with the updated day (goal and summary follow the mood). */
export async function putMentorCheckin(mood: MentorMood): Promise<MentorToday> {
  return parseMentorToday(await api.put<unknown>("/mentor/checkin", { mood }));
}

/** `POST /mentor/chat`: same body, reply and errors as `/ai/chat`; text only. */
export function sendMentorChatMessage(messages: AiChatMessage[]): Promise<AiChatMessage> {
  return postChatMessages(
    "/mentor/chat",
    messages.map((message) => ({ ...message, attachments: [] })),
    `Não foi possível conversar com o ${MENTOR_NAME}`,
  );
}

/** `GET /mentor/reports?kind=`: most recent first (up to 12); the API makes the last closed period first. */
export async function fetchMentorReports(kind: MentorReportKind): Promise<MentorReportSummary[]> {
  const payload = record(await api.get<unknown>(`/mentor/reports?kind=${kind}`));
  return records(payload.items).flatMap(parseReportSummary);
}

/**
 * `GET /mentor/reports/{id}`: the whole report. The first open writes the
 * mentor's opinion (quota permitting), so it may take a few seconds; asking
 * again after `no_quota`/`failed` is the retry. 404 for missing or someone else's.
 */
export async function fetchMentorReport(id: number): Promise<MentorReport> {
  const report = parseReport(await api.get<unknown>(`/mentor/reports/${id}`));
  if (!report) throw new Error("Invalid mentor report");
  return report;
}

/** `GET /mentor/reports/{id}/pdf`: the bytes and the server's file name (the report's as fallback). */
export async function fetchMentorReportPdf(report: MentorReport): Promise<{ blob: Blob; filename: string }> {
  const response = await api.getForResponse(`/mentor/reports/${report.id}/pdf`);
  const disposition = response.headers.get("content-disposition") ?? "";
  const filename = /filename="?([^";]+)"?/i.exec(disposition)?.[1]?.trim() || report.pdfFilename;
  const blob = await response.blob();
  if (blob.size === 0) throw new Error("Empty mentor report PDF");
  return { blob, filename };
}

type JsonRecord = Record<string, unknown>;

function record(raw: unknown): JsonRecord {
  return isJsonObject(raw) ? raw : {};
}

function records(raw: unknown): JsonRecord[] {
  return Array.isArray(raw) ? raw.filter(isJsonObject) : [];
}

function text(raw: unknown): string {
  return typeof raw === "string" || typeof raw === "number" ? String(raw).trim() : "";
}

function optionalInt(raw: unknown): number | null {
  const value = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
  return Number.isFinite(value) ? Math.round(value) : null;
}

function int(raw: unknown): number {
  return Math.max(0, optionalInt(raw) ?? 0);
}

/** Calendar day `YYYY-MM-DD` as a local date (no time zone shift). */
function parseDay(raw: unknown): { key: string; date: Date } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text(raw));
  if (!match) return null;
  return {
    key: `${match[1]}-${match[2]}-${match[3]}`,
    date: new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  };
}

function parseInstant(raw: unknown): Date | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseStatus(raw: unknown): MentorFrequencyStatus {
  const value = text(raw).toLowerCase();
  return value === "attention" || value === "away" ? value : "ok";
}

function parsePlanItem(item: JsonRecord): MentorPlanItem[] {
  const subcategory = text(item.subcategory);
  const count = int(item.count);
  const reason = text(item.reason);
  // The due-reviews line has no subject: it opens the reviews round.
  if ((!subcategory && reason !== MENTOR_PLAN_REVIEWS) || count === 0) return [];
  return [
    {
      discipline: text(item.discipline),
      subcategory,
      tema: text(item.tema) || null,
      count,
      reason,
      detail: text(item.detail),
    },
  ];
}

function parseAttentionItem(item: JsonRecord): MentorAttentionItem[] {
  const subcategory = text(item.subcategory);
  if (!subcategory) return [];
  return [
    {
      discipline: text(item.discipline),
      subcategory,
      tema: text(item.tema) || null,
      wrong: int(item.wrong),
      total: int(item.total),
      accuracy: optionalInt(item.accuracy),
      hint: text(item.hint),
    },
  ];
}

/** Tolerates missing blocks and empty lists: every section has a usable empty value. */
export function parseMentorToday(payload: unknown): MentorToday {
  const root = record(payload);
  const goal = record(root.goal);
  const frequency = record(root.frequency);
  const exam = isJsonObject(root.exam) ? root.exam : null;

  const last7Days = records(frequency.last_7_days).flatMap((item): MentorDay[] => {
    const day = parseDay(item.date);
    return day ? [{ ...day, studied: item.studied === true }] : [];
  });

  return {
    date: parseDay(root.date)?.date ?? null,
    mentorName: text(record(root.mentor).name) || MENTOR_NAME,
    message: text(root.message),
    todaySummary: text(root.today_summary) || null,
    messageUpdatedAt: parseInstant(root.message_updated_at),
    goal: {
      todayTarget: int(goal.today_target),
      challenge: optionalInt(goal.challenge),
      todayText: text(goal.today_text),
      answeredToday: int(goal.answered_today),
      weeklyTarget: int(goal.weekly_target),
      weeklyDone: int(goal.weekly_done),
      monthlyTarget: int(goal.monthly_target),
      monthlyDone: int(goal.monthly_done),
    },
    plan: records(root.plan).flatMap(parsePlanItem),
    frequency: {
      streakDays: int(frequency.streak_days),
      studiedDaysLast7: int(frequency.studied_days_last_7),
      last7Days,
      daysSinceLastStudy: optionalInt(frequency.days_since_last_study),
      status: parseStatus(frequency.status),
      note: text(frequency.note),
    },
    // The screen shows at most three, as the contract promises.
    attention: records(root.attention).flatMap(parseAttentionItem).slice(0, 3),
    achievements: records(root.achievements)
      .map((item) => ({ kind: text(item.kind), text: text(item.text) }))
      .filter((item) => item.text !== ""),
    exam: exam
      ? {
          exam: text(exam.exam),
          examDate: parseDay(exam.exam_date)?.date ?? null,
          daysLeft: optionalInt(exam.days_left),
          questionsUntilExam: optionalInt(exam.questions_until_exam),
        }
      : null,
    mood: parseMood(record(root.checkin).mood),
    reviewsDueToday: int(record(root.reviews).due_today),
    reports: parseReportsBlock(root.reports),
    oabForecast: parseOabForecast(root.oab_forecast),
  };
}

function parseMood(raw: unknown): MentorMood | null {
  const value = text(raw).toLowerCase();
  return value === "cansado" || value === "normal" || value === "animado" ? value : null;
}

function parseReportsBlock(raw: unknown): MentorReportsBlock {
  const block = record(raw);
  return {
    latestWeekly: parseReportSummary(record(block.latest_weekly))[0] ?? null,
    latestMonthly: parseReportSummary(record(block.latest_monthly))[0] ?? null,
    unseen: block.unseen === true,
  };
}

function parseReportKind(raw: unknown): MentorReportKind | null {
  const value = text(raw).toLowerCase();
  return value === "weekly" || value === "monthly" ? value : null;
}

/** Empty when the id, kind or period is missing: a row without them cannot open anything. */
function parseReportSummary(item: JsonRecord): MentorReportSummary[] {
  const id = optionalInt(item.id);
  const kind = parseReportKind(item.kind);
  const start = parseDay(item.period_start);
  const end = parseDay(item.period_end);
  if (id === null || id <= 0 || !kind || !start || !end) return [];
  const summary = record(item.summary);
  return [
    {
      id,
      kind,
      periodStart: start.date,
      periodEnd: end.date,
      title: text(item.title),
      answered: int(summary.answered),
      accuracy: int(summary.accuracy),
      answeredDelta: optionalInt(summary.answered_delta),
      accuracyDeltaPoints: optionalInt(summary.accuracy_delta_points),
      seen: item.seen === true,
    },
  ];
}

function parseTotals(item: JsonRecord): MentorReportTotals {
  return {
    answered: int(item.answered),
    correct: int(item.correct),
    accuracy: int(item.accuracy),
    studySeconds: int(item.study_seconds),
    studiedDays: int(item.studied_days),
    bestStreak: int(item.best_streak),
  };
}

function parsePrevious(raw: unknown): MentorReportPrevious | null {
  if (!isJsonObject(raw)) return null;
  return {
    ...parseTotals(raw),
    periodStart: parseDay(raw.period_start)?.date ?? null,
    periodEnd: parseDay(raw.period_end)?.date ?? null,
  };
}

function parseTopic(item: JsonRecord): MentorReportTopic[] {
  const subcategory = text(item.subcategory);
  if (!subcategory) return [];
  return [
    {
      discipline: text(item.discipline),
      subcategory,
      tema: text(item.tema) || null,
      answered: int(item.answered),
      accuracy: int(item.accuracy),
      correct: optionalInt(item.correct),
      previousAccuracy: optionalInt(item.previous_accuracy),
      gainPoints: optionalInt(item.gain_points),
    },
  ];
}

function parseReport(payload: unknown): MentorReport | null {
  const root = record(payload);
  const summary = parseReportSummary(root)[0];
  if (!summary) return null;
  const data = record(root.data);
  const deltas = record(data.deltas);
  const goals = record(data.goals);
  const reviews = record(data.reviews);
  const checkins = record(data.checkins);
  const opinion = text(root.opinion) || null;
  return {
    ...summary,
    opinion,
    // The text decides: a "ready" without it cannot be shown, so it is a failure to retry.
    opinionStatus: opinion ? "ready" : text(root.opinion_status) === "no_quota" ? "no_quota" : "failed",
    pdfFilename: text(root.pdf_filename) || `cognix-relatorio-${summary.id}.pdf`,
    data: {
      periodDays: int(data.period_days),
      totals: parseTotals(record(data.totals)),
      previous: parsePrevious(data.previous),
      deltas: {
        answered: optionalInt(deltas.answered),
        accuracyPoints: optionalInt(deltas.accuracy_points),
        studySeconds: optionalInt(deltas.study_seconds),
        studiedDays: optionalInt(deltas.studied_days),
      },
      goals: {
        dailyTarget: int(goals.daily_target),
        daysGoalMet: int(goals.days_goal_met),
        weeklyTarget: optionalInt(goals.weekly_target),
        weeklyMet: typeof goals.weekly_met === "boolean" ? goals.weekly_met : null,
        monthlyTarget: optionalInt(goals.monthly_target),
        monthlyMet: typeof goals.monthly_met === "boolean" ? goals.monthly_met : null,
        monthlyPercent: optionalInt(goals.monthly_percent),
      },
      subjects: records(data.subjects).flatMap((item) => {
        const subcategory = text(item.subcategory);
        if (!subcategory) return [];
        return [
          {
            discipline: text(item.discipline),
            subcategory,
            answered: int(item.answered),
            correct: int(item.correct),
            accuracy: int(item.accuracy),
            previousAccuracy: optionalInt(item.previous_accuracy),
            accuracyDeltaPoints: optionalInt(item.accuracy_delta_points),
          },
        ];
      }),
      difficulties: records(data.difficulties).flatMap(parseTopic).slice(0, 3),
      evolution: records(data.evolution).flatMap(parseTopic).slice(0, 3),
      reviews: { done: int(reviews.done), mastered: int(reviews.mastered), completed: int(reviews.completed) },
      checkins: {
        total: int(checkins.total),
        cansado: int(checkins.cansado),
        normal: int(checkins.normal),
        animado: int(checkins.animado),
      },
    },
  };
}
