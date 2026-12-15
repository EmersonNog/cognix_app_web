"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/src/lib/firebase";
import {
  examDatesError,
  fetchExamPriorityOptions,
  saveFirstAccess,
  type ExamDates,
} from "@/src/modules/exam/model/exam-api";
import type { StudyExam } from "@/src/modules/exam/model/exam-types";
import { setCachedStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { MAX_PRIORITY_DISCIPLINES } from "@/src/modules/study-plan/model/study-plan-api";
import { DEFAULT_STUDY_PLAN_INPUT } from "@/src/modules/study-plan/model/study-plan-options";
import type { StudyPlanInput } from "@/src/modules/study-plan/model/study-plan-types";

/** The app's `_Step`: the exam and its date first, then each part of the study plan. */
export const FIRST_ACCESS_STEPS = [
  "exam",
  "examDate",
  "days",
  "minutes",
  "period",
  "questions",
  "focus",
  "priorities",
] as const;
export type FirstAccessStep = (typeof FIRST_ACCESS_STEPS)[number];

/** Priority options of one exam: loading (absent), loaded, or failed. */
export type PriorityOptionsState = string[] | "error" | undefined;

type PlanFields = Omit<StudyPlanInput, "priorityDisciplines">;

export type FirstAccess = {
  step: FirstAccessStep;
  stepIndex: number;
  isLast: boolean;
  exam: StudyExam | null;
  /** Exam and result dates ("Quando é a sua prova?"), both optional. */
  dates: ExamDates;
  datesError: string | null;
  plan: PlanFields;
  priorities: string[];
  priorityOptions: PriorityOptionsState;
  saving: boolean;
  saveError: boolean;
  chooseExam: (exam: StudyExam) => void;
  updateDates: (dates: ExamDates) => void;
  skipDates: () => void;
  updatePlan: (patch: Partial<PlanFields>) => void;
  togglePriority: (option: string) => void;
  retryOptions: () => void;
  back: () => void;
  next: () => void;
};

const NATUREZA_AREA = "ciências da natureza e suas tecnologias";

const NO_DATES: ExamDates = { examDate: null, resultDate: null };

/**
 * First access (FirstAccessScreen): one question per step; everything is saved
 * together at the end with `PUT /users/onboarding`, then the dashboard opens.
 */
export function useFirstAccess(): FirstAccess {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [exam, setExam] = useState<StudyExam | null>(null);
  const [plan, setPlan] = useState<PlanFields>(DEFAULT_STUDY_PLAN_INPUT);
  const [priorities, setPriorities] = useState<string[]>([]);
  const [dates, setDates] = useState<ExamDates>(NO_DATES);
  const [options, setOptions] = useState<Partial<Record<StudyExam, string[] | "error">>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  // Read only from handlers and request callbacks, never while rendering.
  const requests = useRef(new Map<StudyExam, Promise<string[]>>());
  const currentExam = useRef<StudyExam | null>(null);

  const isLast = stepIndex === FIRST_ACCESS_STEPS.length - 1;
  const datesError = examDatesError(dates);

  function optionsFor(target: StudyExam): Promise<string[]> {
    let request = requests.current.get(target);
    if (!request) {
      request = fetchExamPriorityOptions(target);
      requests.current.set(target, request);
      request.then(
        (items) => setOptions((prev) => ({ ...prev, [target]: items })),
        () => setOptions((prev) => ({ ...prev, [target]: "error" })),
      );
    }
    return request;
  }

  /** Medicina starts with Ciências da Natureza chosen (_preselectNatureza). */
  function preselectNatureza(request: Promise<string[]>) {
    request.then(
      (items) => {
        if (currentExam.current !== "medicina") return;
        const natureza = items.find((item) => item.trim().toLowerCase() === NATUREZA_AREA);
        if (natureza) setPriorities((prev) => (prev.length > 0 ? prev : [natureza]));
      },
      () => {},
    );
  }

  function chooseExam(next: StudyExam) {
    const changed = next !== currentExam.current;
    currentExam.current = next;
    if (changed) setPriorities([]);
    setExam(next);
    // Fetched now so the last step opens ready.
    const request = optionsFor(next);
    if (changed && next === "medicina") preselectNatureza(request);
  }

  function retryOptions() {
    if (!exam) return;
    requests.current.delete(exam);
    setOptions((prev) => {
      const rest = { ...prev };
      delete rest[exam];
      return rest;
    });
    const request = optionsFor(exam);
    if (exam === "medicina") preselectNatureza(request);
  }

  function togglePriority(option: string) {
    setPriorities((prev) =>
      prev.includes(option)
        ? prev.filter((p) => p !== option)
        : prev.length < MAX_PRIORITY_DISCIPLINES
          ? [...prev, option]
          : prev,
    );
  }

  function back() {
    if (saving) return;
    setSaveError(false);
    setStepIndex((i) => Math.max(0, i - 1));
  }

  async function save() {
    const chosen = currentExam.current;
    const uid = auth.currentUser?.uid;
    if (!chosen || !uid) return;
    setSaving(true);
    setSaveError(false);
    try {
      await saveFirstAccess(chosen, { ...plan, priorityDisciplines: priorities }, dates);
      setCachedStudyExam(uid, chosen);
      // Stays "saving" until the dashboard replaces this page.
      router.replace("/dashboard");
    } catch {
      setSaveError(true);
      setSaving(false);
    }
  }

  function next() {
    if (saving) return;
    if (FIRST_ACCESS_STEPS[stepIndex] === "examDate" && datesError) return;
    if (!isLast) {
      setStepIndex((i) => Math.min(FIRST_ACCESS_STEPS.length - 1, i + 1));
      return;
    }
    void save();
  }

  /** "Ainda não sei": no dates, next step. */
  function skipDates() {
    if (saving) return;
    setDates(NO_DATES);
    setStepIndex((i) => Math.min(FIRST_ACCESS_STEPS.length - 1, i + 1));
  }

  return {
    step: FIRST_ACCESS_STEPS[stepIndex],
    stepIndex,
    isLast,
    exam,
    dates,
    datesError,
    plan,
    priorities,
    priorityOptions: exam ? options[exam] : undefined,
    saving,
    saveError,
    chooseExam,
    updateDates: setDates,
    skipDates,
    updatePlan: (patch) => setPlan((prev) => ({ ...prev, ...patch })),
    togglePriority,
    retryOptions,
    back,
    next,
  };
}
