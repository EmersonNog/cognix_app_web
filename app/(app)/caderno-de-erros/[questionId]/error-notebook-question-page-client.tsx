"use client";

import dynamic from "next/dynamic";
import type { ErrorNotebookView } from "@/src/modules/error-notebook/model/error-notebook-types";

const ErrorNotebookQuestionScreen = dynamic(
  () =>
    import("@/src/modules/error-notebook/view/screens/error-notebook-question-screen").then((m) => ({
      default: m.ErrorNotebookQuestionScreen,
    })),
  { ssr: false },
);

/** One question of the Caderno de erros, with its correction and "Já aprendi". */
export function ErrorNotebookQuestionPageClient({ questionId, view }: { questionId: number; view: ErrorNotebookView }) {
  return <ErrorNotebookQuestionScreen questionId={questionId} view={view} />;
}
