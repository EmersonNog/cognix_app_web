import { fetchQuestions } from "@/src/modules/training/model/training-api";
import {
  fetchRemoteSession,
  pickMostRecent,
  readLocal,
  type PersistedSessionState,
} from "@/src/modules/training/model/session-persistence";
import type { TrainingSessionState } from "@/src/modules/training/model/training-session-state";
import type { QuestionItem } from "@/src/modules/training/model/training-types";

const QUESTIONS_PAGE_SIZE = 200;

export interface TrainingSessionLoadResult {
  questions: QuestionItem[];
  restore?: Partial<TrainingSessionState>;
  completed: boolean;
}

export async function loadTrainingSession(
  disciplina: string,
  subcategoria: string,
): Promise<TrainingSessionLoadResult> {
  const [questionsResult, remoteState] = await Promise.allSettled([
    Promise.all([
      fetchQuestions(disciplina, subcategoria, QUESTIONS_PAGE_SIZE, 0),
      fetchQuestions(disciplina, subcategoria, QUESTIONS_PAGE_SIZE, QUESTIONS_PAGE_SIZE),
    ]),
    fetchRemoteSession(disciplina, subcategoria),
  ]);

  if (questionsResult.status === "rejected") {
    throw questionsResult.reason;
  }

  const [page1, page2] = questionsResult.value;
  const questions = [...page1.items, ...page2.items];

  if (questions.length === 0) {
    throw new Error("Nenhuma questão encontrada para essa categoria.");
  }

  const local = readLocal(disciplina, subcategoria);
  const remote = remoteState.status === "fulfilled" ? remoteState.value : null;
  const saved = pickMostRecent(local, remote);
  const restored = buildRestoreFromSavedSession(saved, questions, disciplina, subcategoria);

  return {
    questions,
    restore: restored.restore,
    completed: restored.completed,
  };
}

function buildRestoreFromSavedSession(
  saved: PersistedSessionState | null,
  questions: QuestionItem[],
  disciplina: string,
  subcategoria: string,
): { restore?: Partial<TrainingSessionState>; completed: boolean } {
  if (!saved || saved.discipline !== disciplina || saved.subcategory !== subcategoria) {
    return { completed: false };
  }

  const savedIds = new Set((saved.questions ?? []).map((question) => question.id));
  const currentIds = new Set(questions.map((question) => question.id));
  const overlap = [...savedIds].filter((id) => currentIds.has(id)).length;

  if (overlap <= 0 && !saved.completed) {
    return { completed: false };
  }

  const completed = Boolean(saved.completed);

  return {
    completed,
    restore: {
      currentIndex: completed
        ? questions.length
        : clampSessionIndex(saved.currentIndex, questions.length),
      selections: toNumberKeyRecord(saved.selections),
      isCorrect: toNumberKeyRecord(saved.isCorrect),
      correctLetter: toNumberKeyRecord(saved.correctLetter),
      feedbackQuestionId: saved.feedbackQuestionId ?? null,
    },
  };
}

function clampSessionIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(Math.max(index, 0), total - 1);
}

function toNumberKeyRecord<T>(raw: Record<string, T> | undefined): Record<number, T> {
  const result: Record<number, T> = {};
  Object.entries(raw ?? {}).forEach(([key, value]) => {
    const id = Number(key);
    if (Number.isFinite(id)) {
      result[id] = value;
    }
  });
  return result;
}
