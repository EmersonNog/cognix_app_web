import {
  fetchAllQuestions,
  fetchDueReviewsRound,
  fetchNotebookRound,
  fetchQuestionRound,
  fetchQuestionsByIds,
  fetchRandomRound,
  fetchTrailRound,
} from "@/src/modules/training/model/training-api";
import { readLatestSession, snapshotMode } from "@/src/modules/training/model/session-persistence";
import { mixedSessionKind, notebookSessionFilter } from "@/src/modules/training/model/training-routes";
import type {
  TrainingSessionLoad,
  TrainingSessionSetup,
} from "@/src/modules/training/model/training-session-state";
import type {
  CompletedSessionSnapshot,
  InProgressSessionSnapshot,
  QuestionItem,
  QuestionRound,
} from "@/src/modules/training/model/training-types";

/**
 * Restores the saved session when it belongs to the requested mode (app's
 * restoreTrainingSessionSnapshot), otherwise loads new questions. A snapshot
 * of another mode is ignored and overwritten by the new session; a finished
 * round or review never reopens, a finished simulado shows its result.
 */
export async function loadTrainingSession(
  discipline: string,
  subcategory: string,
  setup: TrainingSessionSetup,
): Promise<TrainingSessionLoad> {
  const saved = await readLatestSession(discipline, subcategory);
  if (saved && snapshotMode(saved) === setup.mode) {
    if (saved.completed) {
      if (setup.mode === "full") return completedLoad(saved);
    } else {
      const restored = await restoreInProgress(saved, discipline, subcategory, setup);
      if (restored) return restored;
    }
  }
  return { kind: "fresh", ...(await loadFreshQuestions(discipline, subcategory, setup)) };
}

/** App's training_session_question_loader.dart: a round is the whole session; full is every question, shuffled. */
async function loadFreshQuestions(
  discipline: string,
  subcategory: string,
  setup: TrainingSessionSetup,
): Promise<{ questions: QuestionItem[]; levelText: string | null }> {
  if (setup.mode === "full" && !setup.trail && mixedSessionKind(discipline, subcategory) === null) {
    return { questions: shuffle(await fetchAllQuestions(discipline, subcategory)), levelText: null };
  }
  const { items, levelText } = await fetchRound(discipline, subcategory, setup);
  return { questions: items, levelText };
}

function fetchRound(discipline: string, subcategory: string, setup: TrainingSessionSetup): Promise<QuestionRound> {
  if (setup.trail) return fetchTrailRound(setup.trail, setup.roundSize, discipline, subcategory);
  switch (mixedSessionKind(discipline, subcategory)) {
    case "random":
      return fetchRandomRound(setup.roundSize, discipline, subcategory);
    case "reviews":
      return fetchDueReviewsRound(setup.roundSize, discipline, subcategory);
    case "notebook": {
      const filter = notebookSessionFilter(subcategory, setup.notebookArea);
      return fetchNotebookRound(filter, setup.roundSize, discipline, subcategory);
    }
    case null:
      return fetchQuestionRound(
        discipline,
        subcategory,
        setup.roundSize,
        setup.mode === "review" ? "review" : "new",
        setup.temas,
      );
  }
}

function completedLoad(saved: CompletedSessionSnapshot): TrainingSessionLoad {
  const review = saved.review;
  return {
    kind: "completed",
    result: saved.result,
    review: review
      ? {
          questions: review.questions,
          selections: review.lastSubmitted,
          isCorrect: review.isCorrect,
          correctLetter: review.correctLetter,
        }
      : null,
  };
}

async function restoreInProgress(
  saved: InProgressSessionSnapshot,
  discipline: string,
  subcategory: string,
  setup: TrainingSessionSetup,
): Promise<TrainingSessionLoad | null> {
  // The server copy keeps only ids (app's hydrateTrainingSessionState).
  let questions = saved.questions ?? (await fetchQuestionsByIds(saved.questionIds, discipline, subcategory));
  if (questions.length === 0) return null;

  // A simulado saved by the app holds only the pages it had loaded: add the rest.
  if (setup.mode === "full" && questions.length < (saved.totalAvailable ?? 0)) {
    const loaded = new Set(questions.map((question) => question.id));
    const missing = (await fetchAllQuestions(discipline, subcategory)).filter((question) => !loaded.has(question.id));
    questions = [...questions, ...shuffle(missing)];
  }

  const byId = new Map(questions.map((question) => [question.id, question]));
  const selections: Record<number, string> = {};
  const pending: Record<number, string> = {};
  const isCorrect: Record<number, boolean | null> = {};
  const correctLetter: Record<number, string> = {};

  Object.entries(saved.lastSubmitted).forEach(([key, letter]) => {
    const id = Number(key);
    if (!byId.has(id)) return;
    selections[id] = letter;
    isCorrect[id] = saved.isCorrect[key] ?? null;
  });
  Object.entries(saved.selections).forEach(([key, index]) => {
    const id = Number(key);
    const letter = byId.get(id)?.alternatives[index]?.letter;
    if (letter && letter !== selections[id]) pending[id] = letter;
  });
  Object.entries(saved.correctOptionIndexByQuestionId).forEach(([key, index]) => {
    const id = Number(key);
    const letter = byId.get(id)?.alternatives[index]?.letter;
    if (letter) correctLetter[id] = letter;
  });

  return {
    kind: "restored",
    questions,
    roundSize: saved.roundSize ?? setup.roundSize,
    temas: saved.temas ?? [],
    currentIndex: saved.currentIndex,
    elapsedSeconds: saved.elapsedSeconds,
    paused: saved.paused,
    levelText: saved.levelText ?? null,
    feedbackQuestionId: saved.showingAnswerFeedback ? saved.feedbackQuestionId : null,
    pending,
    selections,
    isCorrect,
    correctLetter,
  };
}

/** Fisher–Yates, on a copy. */
function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
