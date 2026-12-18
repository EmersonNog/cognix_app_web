"use client";

import dynamic from "next/dynamic";
import type { ErrorNotebookView } from "@/src/modules/error-notebook/model/error-notebook-types";

const ErrorNotebookScreen = dynamic(
  () =>
    import("@/src/modules/error-notebook/view/screens/error-notebook-screen").then((m) => ({
      default: m.ErrorNotebookScreen,
    })),
  { ssr: false },
);

/** The app's Caderno de erros, opened from the Mentoria or from Questões. */
export function ErrorNotebookPageClient({ view }: { view: ErrorNotebookView }) {
  return <ErrorNotebookScreen view={view} />;
}
