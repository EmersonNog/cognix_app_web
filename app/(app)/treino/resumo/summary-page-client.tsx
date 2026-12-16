"use client";

import dynamic from "next/dynamic";

const SummaryScreen = dynamic(
  () =>
    import("@/src/modules/summaries/view/screens/summary-screen").then(
      (m) => ({ default: m.SummaryScreen })
    ),
  { ssr: false }
);

export function SummaryPageClient({
  disciplina,
  subcategoria,
}: {
  disciplina: string;
  subcategoria: string;
}) {
  return <SummaryScreen key={`${disciplina}\u0000${subcategoria}`} disciplina={disciplina} subcategoria={subcategoria} />;
}
