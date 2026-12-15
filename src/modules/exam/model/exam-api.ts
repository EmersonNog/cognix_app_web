import { api } from "@/src/lib/api-client";
import { MAX_PRIORITY_DISCIPLINES } from "@/src/modules/study-plan/model/study-plan-api";
import type { StudyPlanInput } from "@/src/modules/study-plan/model/study-plan-types";
import {
  parseStudyExam,
  type ExamGoal,
  type ExamOutcome,
  type SavedStudyExam,
  type StudyExam,
} from "@/src/modules/exam/model/exam-types";

/** The exam saved for the signed-in user (null if they never chose one) and the vestibulares switch. */
export async function fetchStudyExam(): Promise<SavedStudyExam> {
  const res = await api.get<{ exam?: unknown; include_vestibulares?: unknown }>("/users/exam");
  return { exam: parseStudyExam(res.exam), includeVestibulares: res.include_vestibulares === true };
}

export async function saveStudyExam(exam: StudyExam): Promise<void> {
  await api.put("/users/exam", { exam });
}

/** ENEM only: adds (or removes) the vestibular questions in Questões. Resolves to the saved value. */
export async function saveIncludeVestibulares(enabled: boolean): Promise<boolean> {
  const res = await api.put<{ include_vestibulares?: unknown }>("/users/exam/include-vestibulares", { enabled });
  return res.include_vestibulares === true;
}

/** What the student can prioritise in the study plan of `exam`: the ENEM areas or the exam's subjects. */
export async function fetchExamPriorityOptions(exam: StudyExam): Promise<string[]> {
  const res = await api.get<{ options?: unknown }>(`/users/exam/${exam}/priority-options`);
  return Array.isArray(res.options)
    ? res.options.map((o) => String(o ?? "").trim()).filter((o) => o.length > 0)
    : [];
}

/** First access: saves the exam, the study plan and the exam dates (if known) in one request. */
export async function saveFirstAccess(exam: StudyExam, plan: StudyPlanInput, dates: ExamDates): Promise<void> {
  await api.put("/users/onboarding", {
    exam,
    study_plan: {
      study_days_per_week: plan.studyDaysPerWeek,
      minutes_per_day: plan.minutesPerDay,
      preferred_period: plan.preferredPeriod,
      weekly_questions_goal: plan.weeklyQuestionsGoal,
      focus_mode: plan.focusMode,
      priority_disciplines: plan.priorityDisciplines.slice(0, MAX_PRIORITY_DISCIPLINES),
    },
    ...(dates.examDate ? { exam_date: dates.examDate } : {}),
    ...(dates.resultDate ? { result_date: dates.resultDate } : {}),
  });
}

/** Exam and result dates as typed in a date input (YYYY-MM-DD); null = not known. */
export type ExamDates = { examDate: string | null; resultDate: string | null };

/** A result date before the exam date is refused by the API too. */
export function examDatesError({ examDate, resultDate }: ExamDates): string | null {
  if (examDate && resultDate && resultDate < examDate) return "A data do resultado precisa ser depois da prova.";
  return null;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function parseExamGoal(raw: Record<string, unknown>): ExamGoal {
  const day = (value: unknown) => (typeof value === "string" && ISO_DAY.test(value.slice(0, 10)) ? value.slice(0, 10) : null);
  const days = Number(raw.days_to_exam);
  return {
    examDate: day(raw.exam_date),
    resultDate: day(raw.result_date),
    outcome: raw.outcome === "aprovado" || raw.outcome === "nao_aprovado" ? raw.outcome : null,
    daysToExam: raw.days_to_exam === null || raw.days_to_exam === undefined || !Number.isFinite(days) ? null : Math.trunc(days),
    askOutcome: raw.ask_outcome === true,
  };
}

export function fetchExamGoal(): Promise<ExamGoal> {
  return api.get<Record<string, unknown>>("/users/exam-goal").then(parseExamGoal);
}

/** Saves both dates (null clears one); changing them clears the reported outcome. */
export function saveExamGoal(dates: ExamDates): Promise<ExamGoal> {
  return api
    .put<Record<string, unknown>>("/users/exam-goal", { exam_date: dates.examDate, result_date: dates.resultDate })
    .then(parseExamGoal);
}

export function saveExamOutcome(outcome: ExamOutcome): Promise<ExamGoal> {
  return api.put<Record<string, unknown>>("/users/exam-goal/outcome", { outcome }).then(parseExamGoal);
}
