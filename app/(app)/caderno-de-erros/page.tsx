import type { Metadata } from "next";
import { parseErrorNotebookView } from "@/src/modules/error-notebook/model/error-notebook-types";
import { ErrorNotebookPageClient } from "./error-notebook-page-client";

export const metadata: Metadata = { title: "Caderno de erros" };

export default async function ErrorNotebookPage({
  searchParams,
}: {
  searchParams: Promise<{ de?: string; materia?: string; area?: string }>;
}) {
  return <ErrorNotebookPageClient view={parseErrorNotebookView(await searchParams)} />;
}
