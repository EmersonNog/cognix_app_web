import type { StudyExam } from "@/src/modules/exam/model/exam-types";
import type { AnalyticsData } from "@/src/modules/performance/model/analytics-types";

type SampleSubject = [discipline: string, subject: string, accuracy: number, answered: number];

const SUBJECTS_OAB: SampleSubject[] = [
  ["Direito Civil", "Contratos", 82, 22],
  ["Direito Constitucional", "Direitos fundamentais", 74, 19],
  ["Ética Profissional", "Estatuto da OAB", 63, 16],
  ["Direito Penal", "Teoria do crime", 55, 11],
  ["Direito Tributário", "Tributos em espécie", 41, 12],
];

const SUBJECTS_MEDICINE: SampleSubject[] = [
  ["Pediatria", "Neonatologia", 84, 19],
  ["Clínica Médica", "Cardiologia", 72, 25],
  ["Cirurgia", "Trauma", 61, 18],
  ["Medicina Preventiva", "Epidemiologia", 52, 14],
  ["Ginecologia e Obstetrícia", "Pré-natal", 44, 16],
];

const SUBJECTS_ENEM: SampleSubject[] = [
  ["Ciências Humanas", "Brasil República", 84, 19],
  ["Linguagens", "Interpretação de texto", 76, 25],
  ["Ciências da Natureza", "Ecologia", 63, 16],
  ["Ciências da Natureza", "Eletricidade", 52, 12],
  ["Matemática", "Funções", 42, 24],
];

const DAILY_ACCURACY = [58, 62, 60, 67, 71, 69, 75];
const CALENDAR_COUNTS = [0, 12, 8, 20, 0, 15, 6, 18, 25, 0, 10, 14, 22, 9];

/**
 * Sample analysis rendered (blurred) behind the lock for students without
 * access, with subjects from their exam (the app's _previewAnalytics).
 */
export function previewAnalytics(today: Date, exam: StudyExam | null): AnalyticsData {
  const year = today.getFullYear();
  const month = today.getMonth();
  const subjects =
    exam === "oab" ? SUBJECTS_OAB : exam === "revalida" || exam === "residencia" ? SUBJECTS_MEDICINE : SUBJECTS_ENEM;

  return {
    period: "7",
    summary: {
      answered: 124,
      correct: 84,
      wrong: 40,
      accuracyPercent: 67.7,
      answeredDelta: 18,
      accuracyDeltaPoints: 4.5,
      studySeconds: 45300,
      avgSecondsPerQuestion: 122,
      streakDays: 5,
      reviewCount: 23,
    },
    dailyGoal: { target: 20, doneToday: 15 },
    trend: {
      granularity: "day",
      points: DAILY_ACCURACY.map((accuracy, i) => ({
        start: new Date(year, month, today.getDate() - (6 - i)),
        answered: 18,
        correct: Math.round((18 * accuracy) / 100),
        accuracyPercent: accuracy,
        tracked: 18,
        noHelpPercent: 52 + 3 * i,
      })),
    },
    bySubject: subjects.map(([discipline, subject, accuracy, answered]) => ({
      discipline,
      subject,
      answered,
      correct: Math.round((answered * accuracy) / 100),
      accuracyPercent: accuracy,
    })),
    byDifficulty: [
      { level: "facil", answered: 48, correct: 40, accuracyPercent: 83.3 },
      { level: "medio", answered: 52, correct: 33, accuracyPercent: 63.5 },
      { level: "dificil", answered: 24, correct: 11, accuracyPercent: 45.8 },
    ],
    autonomy: { tracked: 124, noHelp: 84, hint: 27, tutor: 13 },
    weakSkills: [
      { skill: "interpretacao", errors: 14 },
      { skill: "calculo", errors: 11 },
      { skill: "teoria", errors: 8 },
      { skill: "formulas", errors: 5 },
      { skill: "raciocinio", errors: 2 },
    ],
    calendar: {
      month: { year, month: month + 1 },
      days: Array.from({ length: today.getDate() }, (_, i) => ({
        date: new Date(year, month, i + 1),
        answered: CALENDAR_COUNTS[(i + 1) % CALENDAR_COUNTS.length],
      })),
    },
  };
}
