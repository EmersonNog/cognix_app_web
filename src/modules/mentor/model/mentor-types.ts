import type { OabFocusedMock, OabForecast } from "@/src/modules/oab-mock/model/oab-mock-types";
import type { ResumableSession } from "@/src/modules/training/model/training-routes";

/**
 * Mentoria (`GET /mentor/today`, `GET /mentor/exam-plan`, `GET /mentor/outlook`,
 * `GET /mentor/behavior`, `POST /mentor/chat`, `/mentor/reports`): the daily
 * summary, the plan up to the exam, the predictions, how the student studies
 * and the weekly/monthly reports the Mestre Pirangi writes from the student's
 * own numbers, as the app's Mentoria screen.
 */

export const MENTOR_NAME = "Mestre Pirangi";
/** Same 256 px portraits as Cog and Nix (`/tutors/*.png`). */
export const MENTOR_PORTRAIT = "/tutors/pirangi.png";
/** Rembrandt, Filósofo em meditação (1632), Louvre, domínio público. */
export const MENTOR_COVER = "/covers/mentoria.jpg";
export const MENTORIA_HREF = "/mentoria";
export const MENTOR_CHAT_HREF = "/mentoria/conversa";
export const MENTOR_REPORTS_HREF = "/mentoria/relatorios";
export const MENTOR_BEHAVIOR_HREF = "/mentoria/comportamento";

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
  /** Official goal of today: base + catch-up, or the lighter one when tired or close to the exam; 0 on the exam day. */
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
  /** Why it was picked (`reviews`, `errors`, `priority`, `review`, `new`...); free text from the API. */
  reason: string;
  /** `new`: an assunto of the edital never answered before. */
  kind: "new" | "review";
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

/** Where the student is on the way to the exam; decided by the API alone. */
export type MentorPhase =
  | "sem_data"
  | "construcao"
  | "consolidacao"
  | "reta_final"
  | "semana_da_prova"
  | "dia_da_prova"
  | "pos_prova";

/** The last 7 days and the exam day: the exam section leads the screen and what looks past the exam leaves it. */
export function isExamWeek(phase: MentorPhase): boolean {
  return phase === "semana_da_prova" || phase === "dia_da_prova";
}

export interface MentorExam {
  exam: string;
  phase: MentorPhase;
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

/* ─── Até a prova (`GET /mentor/exam-plan`) ─── */

/** Whether the weekly goal covers the edital in time, in one sentence; never suggests a lower goal. */
export interface MentorExamPace {
  text: string;
  /** Weekly goal the button saves; null when there is nothing to apply. */
  applyWeekly: number | null;
}

/** One of the next assuntos to open, all new to the student. */
export interface MentorNextTopic {
  discipline: string;
  subcategory: string;
  tema: string | null;
  detail: string;
}

/** One day of the exam week's script. */
export interface MentorExamDay {
  /** `YYYY-MM-DD`. */
  key: string;
  /** "Quarta, 6 de janeiro". */
  label: string;
  isToday: boolean;
  title: string;
  tasks: string[];
}

export interface MentorExamWeek {
  /** Today up to the exam day. */
  days: MentorExamDay[];
  checklist: string[];
  tips: string[];
}

/** Blocks that do not apply to the phase or the exam are null (or empty): only they are hidden. */
export interface MentorExamPlan {
  phase: MentorPhase;
  title: string;
  text: string;
  coverage: { percent: number; text: string } | null;
  pace: MentorExamPace | null;
  /** "No seu dia: 25% de assunto novo e 75% de revisão." */
  mixText: string | null;
  nextTopics: MentorNextTopic[];
  week: MentorExamWeek | null;
  /** OAB only. */
  focusedMock: OabFocusedMock | null;
}

/* ─── Signals: shared by Suas previsões and Como você estuda ─── */

/**
 * One signal from the student's own history. Every sentence comes ready from
 * the API, as a hypothesis; without enough answers `text` says what is missing.
 */
export interface MentorSignal {
  title: string;
  /** False without enough answers: only `text` is shown. */
  ready: boolean;
  text: string;
}

/** Accuracy over one group of answers: a bar. */
export interface MentorAccuracyGroup {
  label: string;
  accuracy: number;
  answered: number;
}

/** A matéria (or area) to practice, with the fact that brought it up. */
export interface MentorPracticeItem {
  discipline: string;
  /** Null for ENEM and Medicina, studied by area: `discipline` is the area. */
  subcategory: string | null;
  label: string;
  detail: string;
}

/* ─── Suas previsões (`GET /mentor/outlook`) ─── */

/** The home card: one sentence and today's goal. */
export interface MentorOutlookCard {
  text: string;
  tone: "neutral" | "positive" | "attention";
  /** Same goal as the Mentoria's "Seu dia"; null when missing or 0 (exam day). */
  goal: { done: number; target: number } | null;
}

export interface MentorRhythmSignal extends MentorSignal {
  /** The facts behind the sentence; empty when the rhythm is steady. */
  reasons: string[];
}

export interface MentorAccuracyTrendSignal extends MentorSignal {
  /** The last 14 days, then the 14 before them. */
  groups: MentorAccuracyGroup[];
  /** Matérias with falling accuracy, biggest drop first; `detail` is "de 75% para 55%". */
  falling: MentorPracticeItem[];
}

/** Chance of reaching the weekly goal, in words only: no percentage is ever shown. */
export type MentorGoalChance = "done" | "high" | "medium" | "low";

export const MENTOR_GOAL_CHANCE_LABELS: Record<MentorGoalChance, string> = {
  done: "Meta batida",
  high: "Boa chance",
  medium: "Dá, com esforço",
  low: "Difícil neste ritmo",
};

export interface MentorWeeklyGoalSignal extends MentorSignal {
  /** Null without enough history. */
  chance: MentorGoalChance | null;
  /** Until Sunday, today included. */
  daysLeft: number;
  /** Questions a day until Sunday to reach the goal; null when it is done. */
  perDay: number | null;
}

export interface MentorMonthlyGoalSignal extends MentorSignal {
  done: number;
  target: number;
  /** Questions by the end of the month at the current pace; null without enough history. */
  projected: number | null;
}

/** Each part is null when missing or unknown (older or newer API): only that block is hidden. */
export interface MentorOutlook {
  card: MentorOutlookCard | null;
  rhythm: MentorRhythmSignal | null;
  accuracyTrend: MentorAccuracyTrendSignal | null;
  weeklyGoal: MentorWeeklyGoalSignal | null;
  monthlyGoal: MentorMonthlyGoalSignal | null;
}

/* ─── Como você estuda (`GET /mentor/behavior`) ─── */

export interface MentorBestTimeSignal extends MentorSignal {
  /** Key of the period that stands out; null when all are alike. */
  best: string | null;
  /** Only the periods with enough answers, in day order. */
  periods: { key: string; label: string; hours: string; accuracy: number; answered: number }[];
}

/** Accuracy in the first 20 answers in a row and in the ones after them. */
export interface MentorLongSessionsSignal extends MentorSignal {
  groups: MentorAccuracyGroup[];
}

export interface MentorErrorTypesSignal extends MentorSignal {
  /** The largest identified type; "outros" (sem padrão claro) only when it has at least half of the errors. */
  main: string | null;
  /** Only the types with errors. */
  types: { type: string; label: string; count: number; percent: number; tip: string }[];
}

export interface MentorAutonomySignal extends MentorSignal {
  items: { key: string; label: string; count: number; percent: number }[];
}

/** A session stopped for a day or more; `text` is "4 de 10 respondidas, parada há 2 dias". */
export interface MentorPendingSession extends ResumableSession {
  text: string;
}

export interface MentorPendingSignal extends MentorSignal {
  items: MentorPendingSession[];
  /** The simulado OAB in progress, stopped as well; its own page resumes it. */
  mockExam: { title: string; text: string } | null;
}

/** Matérias (or areas) of the exam with no answers in the window. */
export interface MentorAvoidedSignal extends MentorSignal {
  items: MentorPracticeItem[];
}

/** First answers ever to each question, and what became of the wrong ones. */
export interface MentorAttemptsSignal extends MentorSignal {
  /** % right on the first try; null without enough answers. */
  firstTry: number | null;
  /** Wrong questions tried again and, of those, the ones right later. */
  retried: number;
  recovered: number;
  notRetried: number;
}

export interface MentorInterruptionsSignal extends MentorSignal {
  count: number;
  resumed: number;
  /** Questions left without an answer in the sessions not resumed. */
  unanswered: number;
}

/** Blank answers in the latest finished simulados. */
export interface MentorBlankSignal extends MentorSignal {
  blank: number;
  total: number;
  exams: number;
}

/** The matérias most practiced lately and the level the rounds follow in each. */
export interface MentorLevelsSignal extends MentorSignal {
  items: {
    discipline: string;
    /** Null for ENEM and Medicina, studied by area: `discipline` is the area. */
    subcategory: string | null;
    label: string;
    levelLabel: string;
    answered: number;
  }[];
}

/** The student's votes on "Isso ajudou?", by way of explaining. */
export interface MentorExplanationsSignal extends MentorSignal {
  /** Key of the format the explanations now start with; null without a clear one. */
  preferred: string | null;
  items: { format: string; label: string; helpful: number; total: number }[];
}

export interface MentorBehavior {
  windowDays: number;
  /** The Mentoria section's line when nothing stands out or answers are missing; empty with highlights. */
  summaryText: string;
  /** Most important first; the Mentoria section shows two. */
  highlights: { signal: string; title: string; text: string }[];
  bestTime: MentorBestTimeSignal;
  longSessions: MentorLongSessionsSignal;
  errorTypes: MentorErrorTypesSignal;
  autonomy: MentorAutonomySignal;
  pendingSessions: MentorPendingSignal;
  avoided: MentorAvoidedSignal;
  /** Null when the API does not send it (older version). */
  attempts: MentorAttemptsSignal | null;
  interruptions: MentorInterruptionsSignal | null;
  /** Null outside the OAB or without a finished simulado, too. */
  blank: MentorBlankSignal | null;
  /** Null when the API does not send them (older version). */
  levels: MentorLevelsSignal | null;
  explanations: MentorExplanationsSignal | null;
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
  /** Said when easier or harder questions, not the student, explain the change in accuracy. */
  difficultyNote: string | null;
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
