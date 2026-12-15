"use client";

import dynamic from "next/dynamic";

const TrainingDetailScreen = dynamic(
  () =>
    import(
      "@/src/modules/training/view/screens/training-detail-screen"
    ).then((m) => ({ default: m.TrainingDetailScreen })),
  { ssr: false }
);

interface Props {
  disciplina: string;
  subcategoria: string;
  /** Assuntos chosen on arrival (`?assunto=`, from "O que mais cai", the edital or a recommendation). */
  temas: string[];
}

export function MateriaPageClient({ disciplina, subcategoria, temas }: Props) {
  // Another subject (or other assuntos chosen from outside) is a new page, not an update of this one.
  return (
    <TrainingDetailScreen
      key={[disciplina, subcategoria, ...temas].join("\u0000")}
      disciplina={disciplina}
      subcategoria={subcategoria}
      initialTemas={temas}
    />
  );
}
