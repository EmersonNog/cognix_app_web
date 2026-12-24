import { api } from "@/src/lib/api-client";
import { isJsonObject } from "@/src/lib/json";
import { postChatMessages } from "@/src/modules/ai-chat/model/ai-chat-api";
import { parseOabFocusedMock, parseOabForecast } from "@/src/modules/oab-mock/model/oab-mock-api";
import type { AiChatMessage } from "@/src/modules/ai-chat/model/ai-chat";
import type { TrailSessionSource, TrainingSessionMode } from "@/src/modules/training/model/training-types";
import {
  MENTOR_GOAL_CHANCE_LABELS,
  MENTOR_NAME,
  MENTOR_PLAN_REVIEWS,
  type MentorAccuracyGroup,
  type MentorAttentionItem,
  type MentorBehavior,
  type MentorDay,
  type MentorExamDay,
  type MentorExamPace,
  type MentorExamPlan,
  type MentorExamWeek,
  type MentorFrequencyStatus,
  type MentorGoalChance,
  type MentorMood,
  type MentorNextTopic,
  type MentorOutlook,
  type MentorOutlookCard,
  type MentorPendingSession,
  type MentorPhase,
  type MentorPlanItem,
  type MentorPracticeItem,
  type MentorReport,
  type MentorReportKind,
  type MentorReportPrevious,
  type MentorReportsBlock,
  type MentorReportSummary,
  type MentorReportTopic,
  type MentorReportTotals,
  type MentorSignal,
  type MentorToday,
  type MentorWeeklyGoalSignal,
} from "@/src/modules/mentor/model/mentor-types";

/** `GET /mentor/today`: the day's message, goal, plan, frequency, attention points and achievements. */
export async function fetchMentorToday(): Promise<MentorToday> {
  return parseMentorToday(await api.get<unknown>("/mentor/today"));
}

/** `PUT /mentor/checkin`: today's mood; answers with the updated day (goal and summary follow the mood). */
export async function putMentorCheckin(mood: MentorMood): Promise<MentorToday> {
  return parseMentorToday(await api.put<unknown>("/mentor/checkin", { mood }));
}

/** `GET /mentor/exam-plan`: the way to the exam (phase, coverage, pace, exam week), all by rule (no AI). */
export async function fetchMentorExamPlan(): Promise<MentorExamPlan> {
  return parseMentorExamPlan(await api.get<unknown>("/mentor/exam-plan"));
}

/** `POST /mentor/exam-plan/weekly-goal`: only the saved plan's weekly goal; answers with the updated exam plan. */
export async function saveMentorWeeklyGoal(weeklyQuestions: number): Promise<MentorExamPlan> {
  return parseMentorExamPlan(
    await api.post<unknown>("/mentor/exam-plan/weekly-goal", { weekly_questions_goal: weeklyQuestions }),
  );
}

/** `GET /mentor/outlook`: the home card and the predictions, all by rule (no AI, no quota). */
export async function fetchMentorOutlook(): Promise<MentorOutlook> {
  return parseMentorOutlook(await api.get<unknown>("/mentor/outlook"));
}

/** `GET /mentor/behavior`: how the student studies, from the last 30 days of answers. */
export async function fetchMentorBehavior(): Promise<MentorBehavior> {
  return parseMentorBehavior(await api.get<unknown>("/mentor/behavior"));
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

function texts(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.map(text).filter(Boolean) : [];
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
      kind: item.kind === "new" ? "new" : "review",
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
          phase: parsePhase(exam.phase),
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

const PHASES: readonly MentorPhase[] = [
  "sem_data",
  "construcao",
  "consolidacao",
  "reta_final",
  "semana_da_prova",
  "dia_da_prova",
  "pos_prova",
];

/** A phase this version does not know (or a missing one) behaves as no exam date. */
function parsePhase(raw: unknown): MentorPhase {
  return PHASES.find((phase) => phase === raw) ?? "sem_data";
}

function parsePace(pace: JsonRecord): MentorExamPace | null {
  const sentence = text(pace.text);
  if (!sentence) return null;
  const suggested = int(pace.suggested_weekly);
  return { text: sentence, applyWeekly: pace.can_apply === true && suggested > 0 ? suggested : null };
}

function parseNextTopic(item: JsonRecord): MentorNextTopic[] {
  const discipline = text(item.discipline);
  const subcategory = text(item.subcategory);
  if (!discipline || !subcategory) return [];
  return [{ discipline, subcategory, tema: text(item.tema) || null, detail: text(item.detail) }];
}

function parseExamWeek(raw: unknown): MentorExamWeek | null {
  if (!isJsonObject(raw)) return null;
  return {
    days: records(raw.days).flatMap((item): MentorExamDay[] => {
      const label = text(item.label);
      if (!label) return [];
      return [
        {
          key: text(item.date) || label,
          label,
          isToday: item.is_today === true,
          title: text(item.title),
          tasks: texts(item.tasks),
        },
      ];
    }),
    checklist: texts(raw.checklist),
    tips: texts(raw.tips),
  };
}

export function parseMentorExamPlan(payload: unknown): MentorExamPlan {
  const root = record(payload);
  const coverage = record(root.coverage);
  const coverageText = text(coverage.text);
  return {
    phase: parsePhase(root.phase),
    title: text(root.title),
    text: text(root.text),
    coverage: coverageText ? { percent: Math.min(100, int(coverage.percent)), text: coverageText } : null,
    pace: parsePace(record(root.pace)),
    mixText: text(record(root.mix).text) || null,
    nextTopics: records(root.next_topics).flatMap(parseNextTopic).slice(0, 3),
    week: parseExamWeek(root.week),
    focusedMock: parseOabFocusedMock(root.focused_mock),
  };
}

function parseSignal(signal: JsonRecord): MentorSignal {
  return { title: text(signal.title), ready: signal.status === "ready", text: text(signal.text) };
}

/** Null when the block is missing or has nothing to say: the screen skips it. */
function parseOptionalSignal<T>(raw: unknown, parse: (signal: JsonRecord, base: MentorSignal) => T): T | null {
  if (!isJsonObject(raw)) return null;
  const base = parseSignal(raw);
  return base.title && base.text ? parse(raw, base) : null;
}

function parseAccuracyGroup(item: JsonRecord): MentorAccuracyGroup {
  return { label: text(item.label), accuracy: int(item.accuracy), answered: int(item.answered) };
}

/** Empty without the discipline: there is nothing to open. */
function parsePracticeItem(item: JsonRecord, detail: unknown): MentorPracticeItem[] {
  const discipline = text(item.discipline);
  if (!discipline) return [];
  const subcategory = text(item.subcategory) || null;
  return [{ discipline, subcategory, label: text(item.label) || subcategory || discipline, detail: text(detail) }];
}

function parseOutlookCard(card: JsonRecord): MentorOutlookCard | null {
  const sentence = text(card.text);
  if (!sentence) return null;
  const goal = record(card.goal);
  const target = int(goal.target);
  return {
    text: sentence,
    tone: card.tone === "positive" || card.tone === "attention" ? card.tone : "neutral",
    goal: target > 0 ? { done: int(goal.done), target } : null,
  };
}

function isGoalChance(value: string): value is MentorGoalChance {
  return Object.hasOwn(MENTOR_GOAL_CHANCE_LABELS, value);
}

function parseWeeklyGoal(signal: JsonRecord, base: MentorSignal): MentorWeeklyGoalSignal | null {
  const chance = text(signal.chance);
  const known = isGoalChance(chance);
  // A level this version cannot name hides the block.
  if (base.ready && !known) return null;
  return {
    ...base,
    chance: known ? chance : null,
    daysLeft: int(signal.days_left),
    perDay: optionalInt(signal.per_day),
  };
}

export function parseMentorOutlook(payload: unknown): MentorOutlook {
  const root = record(payload);
  const signals = record(root.signals);
  return {
    card: parseOutlookCard(record(root.card)),
    rhythm: parseOptionalSignal(signals.rhythm, (signal, base) => ({
      ...base,
      reasons: records(signal.reasons)
        .map((reason) => text(reason.text))
        .filter(Boolean),
    })),
    accuracyTrend: parseOptionalSignal(signals.accuracy_trend, (signal, base) => ({
      ...base,
      // Both are null without enough answers.
      groups: records([signal.current, signal.previous]).map(parseAccuracyGroup),
      falling: records(signal.falling).flatMap((item) => parsePracticeItem(item, item.text)),
    })),
    weeklyGoal: parseOptionalSignal(signals.weekly_goal, parseWeeklyGoal),
    monthlyGoal: parseOptionalSignal(signals.monthly_goal, (signal, base) => ({
      ...base,
      done: int(signal.done),
      target: int(signal.target),
      projected: optionalInt(signal.projected),
    })),
  };
}

function parseSessionMode(raw: unknown): TrainingSessionMode {
  return raw === "round" || raw === "review" || raw === "checkpoint" ? raw : "full";
}

function parseTrailSource(raw: unknown): TrailSessionSource | null {
  const trail = record(raw);
  const slug = text(trail.slug);
  const unitId = text(trail.unit_id);
  const checkpointId = text(trail.checkpoint_id);
  if (!slug) return null;
  if (checkpointId) return { kind: "checkpoint", slug, checkpointId };
  return unitId ? { kind: "unit", slug, unitId } : null;
}

/** Empty without the pair that names the saved session: there is nothing to continue. */
function parsePendingSession(item: JsonRecord): MentorPendingSession[] {
  const discipline = text(item.discipline);
  const subcategory = text(item.subcategory);
  if (!discipline || !subcategory) return [];
  return [
    {
      discipline,
      subcategory,
      mode: parseSessionMode(item.mode),
      roundSize: optionalInt(item.round_size),
      temas: texts(item.temas),
      trail: parseTrailSource(item.trail),
      text: text(item.text),
    },
  ];
}

export function parseMentorBehavior(payload: unknown): MentorBehavior {
  const root = record(payload);
  const signals = record(root.signals);
  const bestTime = record(signals.best_time);
  const longSessions = record(signals.long_sessions);
  const errorTypes = record(signals.error_types);
  const autonomy = record(signals.autonomy);
  const pending = record(signals.pending_sessions);
  const avoided = record(signals.avoided);
  const mockExam = isJsonObject(pending.mock_exam) ? pending.mock_exam : null;

  return {
    windowDays: int(root.window_days),
    summaryText: text(record(root.summary).text),
    highlights: records(root.highlights)
      .map((item) => ({ signal: text(item.signal), title: text(item.title), text: text(item.text) }))
      .filter((item) => item.text !== ""),
    bestTime: {
      ...parseSignal(bestTime),
      best: text(bestTime.best) || null,
      periods: records(bestTime.periods).map((item) => ({
        key: text(item.key),
        label: text(item.label),
        hours: text(item.hours),
        accuracy: int(item.accuracy),
        answered: int(item.answered),
      })),
    },
    longSessions: {
      ...parseSignal(longSessions),
      // Both are null without enough answers.
      groups: records([longSessions.early, longSessions.late]).map(parseAccuracyGroup),
    },
    errorTypes: {
      ...parseSignal(errorTypes),
      main: text(errorTypes.main) || null,
      types: records(errorTypes.types).map((item) => ({
        type: text(item.type),
        label: text(item.label),
        count: int(item.count),
        percent: int(item.percent),
        tip: text(item.tip),
      })),
    },
    autonomy: {
      ...parseSignal(autonomy),
      items: records(autonomy.items).map((item) => ({
        key: text(item.key),
        label: text(item.label),
        count: int(item.count),
        percent: int(item.percent),
      })),
    },
    pendingSessions: {
      ...parseSignal(pending),
      items: records(pending.items).flatMap(parsePendingSession),
      mockExam: mockExam ? { title: text(mockExam.title), text: text(mockExam.text) } : null,
    },
    avoided: {
      ...parseSignal(avoided),
      items: records(avoided.items).flatMap((item) => parsePracticeItem(item, item.detail)),
    },
    attempts: parseOptionalSignal(signals.attempts, (signal, base) => ({
      ...base,
      firstTry: optionalInt(signal.first_try),
      retried: int(signal.retried),
      recovered: int(signal.recovered),
      notRetried: int(signal.not_retried),
    })),
    interruptions: parseOptionalSignal(signals.interruptions, (signal, base) => ({
      ...base,
      count: int(signal.count),
      resumed: int(signal.resumed),
      unanswered: int(signal.unanswered),
    })),
    blank: parseOptionalSignal(signals.blank, (signal, base) => ({
      ...base,
      blank: int(signal.blank),
      total: int(signal.total),
      exams: int(signal.exams),
    })),
    levels: parseOptionalSignal(signals.levels, (signal, base) => ({
      ...base,
      items: records(signal.items).flatMap((item) => {
        const discipline = text(item.discipline);
        const levelLabel = text(item.level_label);
        if (!discipline || !levelLabel) return [];
        const subcategory = text(item.subcategory) || null;
        return [
          {
            discipline,
            subcategory,
            label: text(item.label) || subcategory || discipline,
            levelLabel,
            answered: int(item.answered),
          },
        ];
      }),
    })),
    explanations: parseOptionalSignal(signals.explanations, (signal, base) => ({
      ...base,
      preferred: text(signal.preferred) || null,
      items: records(signal.items)
        .map((item) => ({
          format: text(item.format),
          label: text(item.label),
          helpful: int(item.helpful),
          total: int(item.total),
        }))
        .filter((item) => item.label !== "" && item.total > 0),
    })),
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
        difficultyNote: text(deltas.difficulty_note) || null,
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
