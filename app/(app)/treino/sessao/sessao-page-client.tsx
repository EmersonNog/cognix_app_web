"use client";

import dynamic from "next/dynamic";
import type { TrainingSessionMode } from "@/src/modules/training/model/training-types";

const TrainingSessionScreen = dynamic(
  () =>
    import(
      "@/src/modules/training/view/screens/training-session-screen"
    ).then((m) => ({ default: m.TrainingSessionScreen })),
  { ssr: false }
);

interface Props {
  disciplina: string;
  subcategoria: string;
  mode: TrainingSessionMode;
  roundSize: number;
  temas: string[];
}

export function SessaoPageClient({ disciplina, subcategoria, mode, roundSize, temas }: Props) {
  // A new subject or mode is a new session, not an update of the current one.
  const sessionKey = [disciplina, subcategoria, mode, roundSize, ...temas].join("\u0000");
  return (
    <TrainingSessionScreen
      key={sessionKey}
      disciplina={disciplina}
      subcategoria={subcategoria}
      mode={mode}
      roundSize={roundSize}
      temas={temas}
    />
  );
}
