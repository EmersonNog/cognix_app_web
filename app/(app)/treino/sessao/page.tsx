import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  DEFAULT_ROUND_SIZE,
  mixedSessionKind,
  parseRoundSizeParam,
  parseSessionModeParam,
  parseTemasParam,
  parseTrailSourceParams,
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
    trilha?: string;
    unidade?: string;
    checkpoint?: string;
    area?: string;
  }>;
}) {
  const params = await searchParams;
  const disciplina = params.disciplina ?? "";
  const subcategoria = params.subcategoria ?? "";

  if (!disciplina || !subcategoria) redirect("/treino");

  const trail = parseTrailSourceParams(params);
  const mixed = mixedSessionKind(disciplina, subcategoria);
  // A trail unit is a round, a trail checkpoint its own mode; both use the app's default size.
  // The random round (whole exam) is always a round; due reviews and the Caderno de erros always review rounds.
  const mode = trail
    ? (trail.kind === "checkpoint" ? "checkpoint" : "round")
    : mixed === "random"
      ? "round"
      : mixed
        ? "review"
        : parseSessionModeParam(params.modo);
  if (!trail && mode === "checkpoint") redirect("/trilha");

  return (
    <SessaoPageClient
      disciplina={disciplina}
      subcategoria={subcategoria}
      mode={mode}
      roundSize={trail ? DEFAULT_ROUND_SIZE : parseRoundSizeParam(params.tamanho)}
      temas={mode === "full" || trail || mixed ? [] : parseTemasParam(params.assunto)}
      trail={trail}
      notebookArea={mixed === "notebook" ? params.area?.trim() || null : null}
    />
  );
}
