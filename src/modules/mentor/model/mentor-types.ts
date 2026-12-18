/**
 * Mentoria (`GET /mentor/today`, `POST /mentor/chat`): the daily summary the
 * Mestre Pirangi writes from the student's own numbers, as the app's Mentoria screen.
 */

export const MENTOR_NAME = "Mestre Pirangi";
/** Same 256 px portraits as Cog and Nix (`/tutors/*.png`). */
export const MENTOR_PORTRAIT = "/tutors/pirangi.png";
/** Rembrandt, Filósofo em meditação (1632), Louvre, domínio público. */
export const MENTOR_COVER = "/covers/mentoria.jpg";
export const MENTORIA_HREF = "/mentoria";
export const MENTOR_CHAT_HREF = "/mentoria/conversa";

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
