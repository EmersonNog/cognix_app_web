/** What the voice tutor needs about the session's questions (app's _tutorQuestionForState / _askTutorForState). */
import type { AttemptResult, QuestionItem } from "@/src/modules/training/model/training-types";
import type { VoiceTutorQuestionHelp, VoiceTutorRoundQuestion } from "@/src/modules/voice-tutor/model/voice-tutor-types";

/** "B) texto", or just the letter when the alternative has no text. */
function describe(question: QuestionItem, letter: string | null | undefined): string | null {
  const key = letter?.trim().toUpperCase();
  if (!key) return null;
  const text = question.alternatives.find((alternative) => alternative.letter.trim().toUpperCase() === key)?.text.trim();
  return text ? `${key}) ${text}` : key;
}

/** Statement, the student's answer and the right one. */
export function tutorRoundQuestion(
  question: QuestionItem,
  result: AttemptResult | undefined,
  correct: boolean | null | undefined,
): VoiceTutorRoundQuestion {
  return {
    statement: question.statement,
    correct: correct ?? null,
    studentAnswer: describe(question, result?.selected_letter),
    correctAnswer: describe(question, result?.correct_letter || question.answerKey),
  };
}

/** "Pedir ajuda" on the question at [number] (1-based). */
export function tutorQuestionHelp(
  question: QuestionItem,
  number: number,
  fallbackDiscipline: string,
  result: AttemptResult | undefined,
  correct: boolean | null | undefined,
): VoiceTutorQuestionHelp {
  const summary = tutorRoundQuestion(question, result, correct);
  return {
    discipline: question.discipline.trim() || fallbackDiscipline,
    number,
    statement: [question.statement, question.alternativesIntroduction?.trim() ?? ""].filter(Boolean).join("\n"),
    alternatives: question.alternatives.map((alternative) => `${alternative.letter.trim().toUpperCase()}) ${alternative.text.trim()}`),
    correctAnswer: summary.correctAnswer,
    studentAnswer: summary.studentAnswer,
    correct: summary.correct,
  };
}
