import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { parseTemasParam } from "@/src/modules/training/model/training-routes";
import { MateriaPageClient } from "./materia-page-client";

export const metadata: Metadata = { title: "Matéria" };

export default async function MateriaPage({
  searchParams,
}: {
  searchParams: Promise<{ disciplina?: string; subcategoria?: string; assunto?: string | string[] }>;
}) {
  const params = await searchParams;
  const disciplina = params.disciplina ?? "";
  const subcategoria = params.subcategoria ?? "";

  if (!disciplina || !subcategoria) redirect("/treino");

  return (
    <MateriaPageClient
      disciplina={disciplina}
      subcategoria={subcategoria}
      temas={parseTemasParam(params.assunto)}
    />
  );
}
