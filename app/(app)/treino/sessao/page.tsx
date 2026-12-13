import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  parseRoundSizeParam,
  parseSessionModeParam,
  parseTemasParam,
} from "@/src/modules/training/model/training-routes";
import { SessaoPageClient } from "./sessao-page-client";

export const metadata: Metadata = { title: "Sessão de Treino" };

export default async function SessaoPage({
  searchParams,
}: {
  searchParams: Promise<{
    disciplina?: string;
    subcategoria?: string;
    modo?: string;
    tamanho?: string;
    assunto?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const disciplina = params.disciplina ?? "";
  const subcategoria = params.subcategoria ?? "";

  if (!disciplina || !subcategoria) redirect("/treino");

  const mode = parseSessionModeParam(params.modo);
  return (
    <SessaoPageClient
      disciplina={disciplina}
      subcategoria={subcategoria}
      mode={mode}
      roundSize={parseRoundSizeParam(params.tamanho)}
      temas={mode === "full" ? [] : parseTemasParam(params.assunto)}
    />
  );
}
