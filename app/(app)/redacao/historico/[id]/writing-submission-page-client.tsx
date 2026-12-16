"use client";

import dynamic from "next/dynamic";

const WritingSubmissionScreen = dynamic(
  () => import("@/src/modules/writing/view/screens/writing-history-screen").then((m) => ({ default: m.WritingSubmissionScreen })),
  { ssr: false },
);

export function WritingSubmissionPageClient({ submissionId }: { submissionId: number }) {
  return <WritingSubmissionScreen submissionId={submissionId} />;
}
