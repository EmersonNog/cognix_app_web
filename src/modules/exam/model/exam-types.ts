import { SUBJECT_BASED_EXAMS } from "@/src/modules/study-plan/model/study-plan-options";

/**
 * What the student is preparing for (the app's StudyExam), chosen once after
 * signup. The API uses it to decide which exam's questions are listed.
 */
export type StudyExam = "enem" | "oab" | "medicina" | "revalida" | "residencia";

const STUDY_EXAMS: readonly StudyExam[] = ["enem", "oab", "medicina", "revalida", "residencia"];

/** How the app names the exam to the student. */
export const EXAM_LABELS: Record<StudyExam, string> = {
  enem: "ENEM",
  oab: "OAB",
  medicina: "Vestibular de Medicina",
  revalida: "Revalida",
  residencia: "Residência Médica",
};

/** OAB, Revalida and Residência are studied by subject (matéria), not by ENEM area. */
export function isSubjectBased(exam: StudyExam) {
  return SUBJECT_BASED_EXAMS.includes(exam);
}

export function parseStudyExam(raw: unknown): StudyExam | null {
  const value = String(raw ?? "").trim().toLowerCase();
  return STUDY_EXAMS.find((exam) => exam === value) ?? null;
}

/**
 * `GET /users/exam`: the exam, and for ENEM whether Questões also lists the
 * vestibular questions (Fuvest, Unicamp, UFPR, Mackenzie).
 */
export type SavedStudyExam = { exam: StudyExam | null; includeVestibulares: boolean };

/** Result of `GET /users/exam` for the gate; `failed` lets the student in, as the app does. */
export type StudyExamCheck = SavedStudyExam & { failed: boolean };

/** The exam with its article, for "Faltam 23 dias para o ENEM". */
export const EXAM_WITH_ARTICLE: Record<StudyExam, string> = {
  enem: "o ENEM",
  oab: "o Exame da OAB",
  medicina: "o vestibular de Medicina",
  revalida: "o Revalida",
  residencia: "a prova de Residência",
};

export type ExamOutcome = "aprovado" | "nao_aprovado";

/**
 * `GET /users/exam-goal`: exam and result dates (YYYY-MM-DD), the outcome the
 * student reported, days left to the exam and whether to ask the outcome now.
 */
export interface ExamGoal {
  examDate: string | null;
  resultDate: string | null;
  outcome: ExamOutcome | null;
  daysToExam: number | null;
  askOutcome: boolean;
}

/** Where the exam date is edited ("Sua prova", in the study plan). */
export const EXAM_DATE_HREF = "/plano#sua-prova";

/** "Faltam 23 dias para o ENEM", "É hoje. Boa prova!", or null without a future exam date. */
export function examCountdownLabel(daysToExam: number | null, exam: StudyExam): string | null {
  if (daysToExam === null || daysToExam < 0) return null;
  if (daysToExam === 0) return "A prova é hoje. Boa prova!";
  const target = EXAM_WITH_ARTICLE[exam];
  return daysToExam === 1 ? `Falta 1 dia para ${target}.` : `Faltam ${daysToExam} dias para ${target}.`;
}
