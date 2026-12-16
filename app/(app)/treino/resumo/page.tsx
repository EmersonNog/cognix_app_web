import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SummaryPageClient } from "./summary-page-client";

export const metadata: Metadata = { title: "Mapa mental" };

export default async function ResumoPage({
  searchParams,
}: {
  searchParams: Promise<{ disciplina?: string; subcategoria?: string }>;
}) {
  const params = await searchParams;
  const disciplina = params.disciplina ?? "";
  const subcategoria = params.subcategoria ?? "";

  if (!disciplina || !subcategoria) redirect("/treino");

  return <SummaryPageClient disciplina={disciplina} subcategoria={subcategoria} />;
}
