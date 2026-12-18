"use client";

import dynamic from "next/dynamic";

const OabMockExamScreen = dynamic(
  () => import("@/src/modules/oab-mock/view/screens/oab-mock-exam-screen").then((m) => ({ default: m.OabMockExamScreen })),
  { ssr: false },
);

/** The simulado in progress, full screen like the question session. */
export function OabMockExamPageClient() {
  return <OabMockExamScreen />;
}
