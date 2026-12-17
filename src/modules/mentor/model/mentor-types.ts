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

export interface MentorGoal {
  todayTarget: number;
  answeredToday: number;
  weeklyTarget: number;
  weeklyDone: number;
}

/** One line of "Separei para você": `count` questions of one subject. */
export interface MentorPlanItem {
  discipline: string;
  subcategory: string;
  /** The assunto inside the subject; null opens the plain subject. */
  tema: string | null;
  count: number;
  /** Why it was picked (`errors`, `priority`, `review`...); free text from the API. */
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
