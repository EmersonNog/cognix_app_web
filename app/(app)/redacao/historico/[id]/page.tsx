import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WritingSubmissionPageClient } from "./writing-submission-page-client";

export const metadata: Metadata = { title: "Versões da redação" };

export default async function WritingSubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const submissionId = Number.parseInt(id, 10);
  if (!Number.isFinite(submissionId)) redirect("/redacao/historico");
  return <WritingSubmissionPageClient submissionId={submissionId} />;
}
