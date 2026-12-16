import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WritingEditorPageClient } from "./writing-editor-page-client";

export const metadata: Metadata = { title: "Escrever redação" };

export default async function WritingEditorPage({
  searchParams,
}: {
  searchParams: Promise<{ tema?: string; modo?: string; versao?: string }>;
}) {
  const params = await searchParams;
  const tema = params.tema ?? "";
  if (!tema) redirect("/redacao");
  return (
    <WritingEditorPageClient
      themeId={tema}
      imageScan={params.modo === "foto"}
      versionId={params.versao ?? null}
    />
  );
}
