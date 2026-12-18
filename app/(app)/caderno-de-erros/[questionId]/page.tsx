import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { errorNotebookHref, parseErrorNotebookView } from "@/src/modules/error-notebook/model/error-notebook-types";
import { ErrorNotebookQuestionPageClient } from "./error-notebook-question-page-client";

export const metadata: Metadata = { title: "Caderno de erros" };

export default async function ErrorNotebookQuestionPage({
  params,
  searchParams,
}: {
  params: Promise<{ questionId: string }>;
  searchParams: Promise<{ de?: string; materia?: string; area?: string }>;
}) {
  const view = parseErrorNotebookView(await searchParams);
  const raw = (await params).questionId;
  const questionId = /^\d+$/.test(raw) ? Number(raw) : 0;
  if (questionId <= 0) redirect(errorNotebookHref(view));
  return <ErrorNotebookQuestionPageClient questionId={questionId} view={view} />;
}
