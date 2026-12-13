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
}

export function MateriaPageClient({ disciplina, subcategoria }: Props) {
  // Another subject is a new page, not an update of this one.
  return (
    <TrainingDetailScreen
      key={`${disciplina}\u0000${subcategoria}`}
      disciplina={disciplina}
      subcategoria={subcategoria}
    />
  );
}
