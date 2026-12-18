import type { OabForecast } from "@/src/modules/oab-mock/model/oab-mock-types";

/**
 * Mentoria (`GET /mentor/today`, `POST /mentor/chat`, `/mentor/reports`): the
 * daily summary and the weekly/monthly reports the Mestre Pirangi writes from
 * the student's own numbers, as the app's Mentoria screen.
 */

export const MENTOR_NAME = "Mestre Pirangi";
/** Same 256 px portraits as Cog and Nix (`/tutors/*.png`). */
export const MENTOR_PORTRAIT = "/tutors/pirangi.png";
/** Rembrandt, Filósofo em meditação (1632), Louvre, domínio público. */
export const MENTOR_COVER = "/covers/mentoria.jpg";
export const MENTORIA_HREF = "/mentoria";
export const MENTOR_CHAT_HREF = "/mentoria/conversa";
export const MENTOR_REPORTS_HREF = "/mentoria/relatorios";

export type MentorFrequencyStatus = "ok" | "attention" | "away";

/** "Como você está hoje?": one tap a day, changeable the same day. */
export type MentorMood = "cansado" | "normal" | "animado";

export const MENTOR_MOODS: readonly { value: MentorMood; label: string }[] = [
  { value: "cansado", label: "Cansado" },
  { value: "normal", label: "Normal" },
  { value: "animado", label: "Animado" },
];

/** One goal count for all (API's single function): today, week and month. */
export interface MentorGoal {
  /** Official goal of today: base + catch-up, or the lighter one when tired. */
  todayTarget: number;
  /** Only when `animado`: optional extra challenge; never changes `todayTarget`. */
  challenge: number | null;
  /** Ready-made line, e.g. "Hoje: 16 questões (12 + 4 para recuperar a semana)"; empty when missing. */
  todayText: string;
  answeredToday: number;
  weeklyTarget: number;
  weeklyDone: number;
  /** Derived, not editable; counts only up to the exam when it falls in this month. */
  monthlyTarget: number;
  monthlyDone: number;
}

/**
 * Plan line of the spaced reviews due today: always first, no subject, and
 * its questions count toward today's goal like any other answer.
 */
export const MENTOR_PLAN_REVIEWS = "reviews";

/** One line of "Separei para você": `count` questions of one subject, or the due reviews. */
export interface MentorPlanItem {
  discipline: string;
  /** Empty on the due-reviews line. */
  subcategory: string;
  /** The assunto inside the subject; null opens the plain subject. */
  tema: string | null;
  count: number;
  /** Why it was picked (`reviews`, `errors`, `priority`, `review`...); free text from the API. */
  reason: string;
  /** Facts only, e.g. "você errou 5 de 7 ontem"; may be empty. */
  detail: string;
}

export interface MentorDay {
  /** `YYYY-MM-DD`, the API's local (Brasília) day. */
  key: string;
  date: Date;
  studied: boolean;
}

export interface MentorFrequency {
  streakDays: number;
  studiedDaysLast7: number;
  /** Oldest first, as sent. */
  last7Days: MentorDay[];
  daysSinceLastStudy: number | null;
  status: MentorFrequencyStatus;
  /** Ready-made text (may be empty when all is fine); a warning when the status is not `ok`. */
  note: string;
}

export interface MentorAttentionItem {
  discipline: string;
  subcategory: string;
  tema: string | null;
  wrong: number;
  total: number;
  accuracy: number | null;
  /** A hypothesis ("Parece que..."), never a diagnosis. */
  hint: string;
}

export interface MentorAchievement {
  /** `accuracy_up`, `streak` or `goal_met`. */
  kind: string;
  text: string;
}

export interface MentorExam {
  exam: string;
  examDate: Date | null;
  daysLeft: number | null;
  /** Questions until the exam at the goal's pace; informative, null without a future exam date. */
  questionsUntilExam: number | null;
}

export interface MentorToday {
  /** Today in Brasília, from the API; null when missing. */
  date: Date | null;
  mentorName: string;
  message: string;
  /** Template line about today's answers (Brasília day); null when nothing was answered today. */
  todaySummary: string | null;
  /** When the stored message was generated; null when missing. */
  messageUpdatedAt: Date | null;
  goal: MentorGoal;
  plan: MentorPlanItem[];
  frequency: MentorFrequency;
  attention: MentorAttentionItem[];
  achievements: MentorAchievement[];
  exam: MentorExam | null;
  /** Today's check-in; null until the student answers. */
  mood: MentorMood | null;
  /** Spaced reviews due today (due date ≤ today). */
  reviewsDueToday: number;
  /** Latest weekly and monthly reports, for the "Relatórios" section. */
  reports: MentorReportsBlock;
  /** Previsão de acertos of the OAB 1st phase; null when the student's exam is not the OAB. */
  oabForecast: OabForecast | null;
}

/* ─── Relatórios (`GET /mentor/reports`, `/mentor/reports/{id}`, `/pdf`) ─── */

export type MentorReportKind = "weekly" | "monthly";

/** The list's tabs; the URL keeps them in Portuguese (`?tipo=semanal`). */
export const MENTOR_REPORT_KINDS: readonly { value: MentorReportKind; label: string; slug: string }[] = [
  { value: "weekly", label: "Semanal", slug: "semanal" },
  { value: "monthly", label: "Mensal", slug: "mensal" },
];

/** `?tipo=` of the list; anything else opens the weekly tab. */
export function parseMentorReportKind(slug: string | undefined): MentorReportKind {
  return MENTOR_REPORT_KINDS.find((kind) => kind.slug === slug)?.value ?? "weekly";
}

export function mentorReportsHref(kind: MentorReportKind = "weekly"): string {
  return kind === "weekly" ? MENTOR_REPORTS_HREF : `${MENTOR_REPORTS_HREF}?tipo=mensal`;
}

export function mentorReportHref(id: number): string {
  return `${MENTOR_REPORTS_HREF}/${id}`;
}

/** One closed week (Monday to Sunday) or calendar month, frozen when generated. */
export interface MentorReportSummary {
  id: number;
  kind: MentorReportKind;
  /** Brasília calendar days, as local dates. */
  periodStart: Date;
  periodEnd: Date;
  /** Ready-made: "Semana de 7 a 13 de dezembro" / "Novembro de 2026". */
  title: string;
  answered: number;
  accuracy: number;
  /** Null when the previous period of the same kind had no answers. */
  answeredDelta: number | null;
  accuracyDeltaPoints: number | null;
  /** The detail was already opened (the "novo" badge is its absence). */
  seen: boolean;
}

export interface MentorReportsBlock {
  latestWeekly: MentorReportSummary | null;
  latestMonthly: MentorReportSummary | null;
  /** Some report was never opened. */
  unseen: boolean;
}

/**
 * `ready`: the opinion is there. `no_quota`: the monthly AI quota ran out.
 * `failed`: the provider failed. Both of the latter come with no opinion, and
 * opening the report again retries.
 */
export type MentorOpinionStatus = "ready" | "no_quota" | "failed";

export interface MentorReportTotals {
  answered: number;
  correct: number;
  accuracy: number;
  studySeconds: number;
  studiedDays: number;
  bestStreak: number;
}

export interface MentorReportPrevious extends MentorReportTotals {
  periodStart: Date | null;
  periodEnd: Date | null;
}

/** Versus the previous period; every field is null when there is nothing to compare. */
export interface MentorReportDeltas {
  answered: number | null;
  accuracyPoints: number | null;
  studySeconds: number | null;
  studiedDays: number | null;
}

/** Base goal of the plan (no historical replanning); weekly or monthly fields only on that kind. */
export interface MentorReportGoals {
  dailyTarget: number;
  daysGoalMet: number;
  weeklyTarget: number | null;
  weeklyMet: boolean | null;
  monthlyTarget: number | null;
  monthlyMet: boolean | null;
  /** Answered ÷ target; may pass 100. */
  monthlyPercent: number | null;
}

/** One matéria (subcategory, the same grouping as Análise). */
export interface MentorReportSubject {
  discipline: string;
  subcategory: string;
  answered: number;
  correct: number;
  accuracy: number;
  /** Null when the matéria had no answers in the previous period. */
  previousAccuracy: number | null;
  accuracyDeltaPoints: number | null;
}

/** One assunto: lowest accuracy (difficulties) or biggest gain (evolution). */
export interface MentorReportTopic {
  discipline: string;
  subcategory: string;
  tema: string | null;
  answered: number;
  accuracy: number;
  /** Difficulties only. */
  correct: number | null;
  /** Evolution only. */
  previousAccuracy: number | null;
  gainPoints: number | null;
}

export interface MentorReportData {
  /** 7, or the days of the month. */
  periodDays: number;
  totals: MentorReportTotals;
  previous: MentorReportPrevious | null;
  deltas: MentorReportDeltas;
  goals: MentorReportGoals;
  /** By volume, biggest first. */
  subjects: MentorReportSubject[];
  difficulties: MentorReportTopic[];
  evolution: MentorReportTopic[];
  /** `done`: due spaced reviews answered; `mastered`/`completed`: left the notebook/review cycle. */
  reviews: { done: number; mastered: number; completed: number };
  checkins: Record<MentorMood, number> & { total: number };
}

export interface MentorReport extends MentorReportSummary {
  opinion: string | null;
  opinionStatus: MentorOpinionStatus;
  /** "cognix-relatorio-semana-2026-12-07.pdf"; the download's fallback name. */
  pdfFilename: string;
  data: MentorReportData;
}

/** "+4", "−3" or "0", with a real minus sign. */
export function mentorSignedLabel(value: number): string {
  return value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : "0";
}

/** "71 questões · 68% de acerto · +4 p.p.": the summary line of list rows and the Mentoria section. */
export function mentorReportSummaryLine(report: MentorReportSummary): string {
  const parts = [`${report.answered} ${report.answered === 1 ? "questão" : "questões"}`, `${report.accuracy}% de acerto`];
  if (report.accuracyDeltaPoints !== null) parts.push(`${mentorSignedLabel(report.accuracyDeltaPoints)} p.p.`);
  return parts.join(" · ");
}

/** "Física — Cinemática", or the subject alone; never the discipline (it is the exam or area). */
export function mentorSubjectLabel({ subcategory, tema }: { subcategory: string; tema: string | null }): string {
  return tema ? `${subcategory} — ${tema}` : subcategory;
}

/** "Atualizado às 15:40", in Brasília time. */
export function mentorUpdatedLabel(date: Date): string {
  const time = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Sao_Paulo",
  }).format(date);
  return `Atualizado às ${time}`;
}
