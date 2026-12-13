import type { StudyPlanInput } from "@/src/modules/study-plan/model/study-plan-types";

// Choices shared by the study plan screen and the first-access setup, the same
// as the app (lib/pages/study_plan/widgets/study_plan_inputs.dart); all inside
// the API's accepted ranges (days 1–7, minutes 15–240, questions 10–400).
export const DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7];
export const MINUTES_OPTIONS = [30, 45, 60, 90, 120, 150];
export const QUESTION_OPTIONS = [20, 40, 60, 80, 120, 160];

export const PERIODS = [
  { value: "flexivel", label: "Flexível" },
  { value: "manha", label: "Manhã" },
  { value: "tarde", label: "Tarde" },
  { value: "noite", label: "Noite" },
];

// Focus modes accepted by the API (constancia | revisao | desempenho).
export const FOCUS_MODES = [
  { value: "constancia", label: "Constância", desc: "Conta mais os dias em que você estudou." },
  { value: "revisao", label: "Revisão", desc: "Conta mais o tempo de estudo acumulado." },
  { value: "desempenho", label: "Desempenho", desc: "Conta mais a quantidade de questões resolvidas." },
];

// Exams studied by subject (matéria) rather than by ENEM area (StudyExam.isSubjectBased).
export const SUBJECT_BASED_EXAMS: readonly string[] = ["oab", "revalida", "residencia"];

/** A plan that was never edited (same starting values as the app and the API). */
export const DEFAULT_STUDY_PLAN_INPUT: StudyPlanInput = {
  studyDaysPerWeek: 5,
  minutesPerDay: 60,
  weeklyQuestionsGoal: 80,
  focusMode: "constancia",
  preferredPeriod: "flexivel",
  priorityDisciplines: [],
};

/** "Ciências Humanas e suas tecnologias" → "Ciências Humanas" (studyPlanShortName). Display only; the full name is saved. */
export function shortPriorityName(name: string) {
  return name.replace(/ e suas tecnologias$/i, "").replace(", Códigos", "");
}
