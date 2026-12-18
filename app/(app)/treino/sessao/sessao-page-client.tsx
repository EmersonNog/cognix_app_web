"use client";

import dynamic from "next/dynamic";
import type { TrailSessionSource, TrainingSessionMode } from "@/src/modules/training/model/training-types";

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
  trail: TrailSessionSource | null;
  notebookArea: string | null;
}

export function SessaoPageClient({ disciplina, subcategoria, mode, roundSize, temas, trail, notebookArea }: Props) {
  // A new subject, mode or trail item is a new session, not an update of the current one.
  const trailKey = trail ? [trail.slug, trail.kind === "unit" ? trail.unitId : trail.checkpointId] : [];
  const sessionKey = [disciplina, subcategoria, mode, roundSize, ...temas, ...trailKey, notebookArea ?? ""].join("\u0000");
  return (
    <TrainingSessionScreen
      key={sessionKey}
      disciplina={disciplina}
      subcategoria={subcategoria}
      mode={mode}
      roundSize={roundSize}
      temas={temas}
      trail={trail}
      notebookArea={notebookArea}
    />
  );
}
