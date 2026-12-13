"use client";

import dynamic from "next/dynamic";

const ExamChoiceScreen = dynamic(
  () =>
    import("@/src/modules/exam/view/screens/exam-choice-screen").then(
      (m) => ({ default: m.ExamChoiceScreen })
    ),
  { ssr: false }
);

export function ProvaPageClient() {
  return <ExamChoiceScreen />;
}
