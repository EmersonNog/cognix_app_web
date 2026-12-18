import { api } from "@/src/lib/api-client";
import { isJsonObject } from "@/src/lib/json";
import { postChatMessages } from "@/src/modules/ai-chat/model/ai-chat-api";
import type { AiChatMessage } from "@/src/modules/ai-chat/model/ai-chat";
import {
  MENTOR_NAME,
  MENTOR_PLAN_REVIEWS,
  type MentorAttentionItem,
  type MentorDay,
  type MentorFrequencyStatus,
  type MentorMood,
  type MentorPlanItem,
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
  };
}

function parseMood(raw: unknown): MentorMood | null {
  const value = text(raw).toLowerCase();
  return value === "cansado" || value === "normal" || value === "animado" ? value : null;
}
