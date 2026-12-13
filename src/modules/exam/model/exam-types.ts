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
