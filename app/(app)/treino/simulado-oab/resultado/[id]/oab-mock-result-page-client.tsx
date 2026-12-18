"use client";

import dynamic from "next/dynamic";

const OabMockResultScreen = dynamic(
  () => import("@/src/modules/oab-mock/view/screens/oab-mock-result-screen").then((m) => ({ default: m.OabMockResultScreen })),
  { ssr: false },
);

/** A delivered simulado: score, per-matéria accuracy and the question-by-question review. */
export function OabMockResultPageClient({ mockId }: { mockId: number }) {
  return <OabMockResultScreen mockId={mockId} />;
}
