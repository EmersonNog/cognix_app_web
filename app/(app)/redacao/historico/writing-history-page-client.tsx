"use client";

import dynamic from "next/dynamic";

const WritingHistoryScreen = dynamic(
  () => import("@/src/modules/writing/view/screens/writing-history-screen").then((m) => ({ default: m.WritingHistoryScreen })),
  { ssr: false },
);

export function WritingHistoryPageClient() {
  return <WritingHistoryScreen />;
}
